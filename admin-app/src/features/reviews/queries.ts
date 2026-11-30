import { getCachedAdminAccess } from "@/features/auth/queries";
import { isValidUuid } from "@/lib/utils";
import type {
  AdminReviewItem,
  FetchAdminReviewsParams,
  FetchAdminReviewsResult,
  ReviewStatus,
  ReviewsStats,
} from "./types";

const PAGE_SIZE = 15;
const MAX_PAGE = 100_000;
const MAX_QUERY_LENGTH = 200;

interface AdminReviewRpcRow {
  id: string;
  technician_id: string;
  technician_name: string | null;
  category_slug: string | null;
  user_id: string;
  reviewer_name: string | null;
  reviewer_email: string | null;
  reviewer_is_banned: boolean | null;
  reviewer_is_deleted: boolean | null;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  hidden_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  total_count: number | string;
}

const EMPTY_RESULT: FetchAdminReviewsResult = {
  reviews: [],
  pinnedReview: null,
  stats: { total: 0, published: 0, hidden: 0 },
  totalFiltered: 0,
  currentPage: 1,
  pageSize: PAGE_SIZE,
};

interface RawPinnedTechnicianRelation {
  full_name: string | null;
  categories: { slug: string | null } | { slug: string | null }[] | null;
}

interface RawPinnedClientRelation {
  full_name: string | null;
  email: string | null;
  is_banned: boolean | null;
  is_deleted: boolean | null;
}

interface RawPinnedReviewRow {
  id: string;
  technician_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  hidden_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  technicians: RawPinnedTechnicianRelation | RawPinnedTechnicianRelation[] | null;
  client_profiles: RawPinnedClientRelation | RawPinnedClientRelation[] | null;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapPinnedRow(row: RawPinnedReviewRow): AdminReviewItem {
  const tech = unwrapSingle(row.technicians);
  const category = unwrapSingle(tech?.categories);
  const client = unwrapSingle(row.client_profiles);
  return {
    id: row.id,
    technician_id: row.technician_id,
    technician_name: tech?.full_name ?? "صنايعي غير معروف",
    category_slug: category?.slug ?? null,
    user_id: row.user_id,
    reviewer_name: client?.full_name ?? "عميل غير معروف",
    reviewer_email: client?.email ?? "",
    reviewer_is_banned: Boolean(client?.is_banned),
    reviewer_is_deleted: Boolean(client?.is_deleted),
    rating: Number(row.rating),
    comment: row.comment ?? null,
    status: row.status,
    hidden_reason: row.hidden_reason ?? null,
    admin_note: row.admin_note ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapRpcRow(row: AdminReviewRpcRow): AdminReviewItem {
  return {
    id: row.id,
    technician_id: row.technician_id,
    technician_name: row.technician_name ?? "صنايعي غير معروف",
    category_slug: row.category_slug ?? null,
    user_id: row.user_id,
    reviewer_name: row.reviewer_name ?? "عميل غير معروف",
    reviewer_email: row.reviewer_email ?? "",
    reviewer_is_banned: Boolean(row.reviewer_is_banned),
    reviewer_is_deleted: Boolean(row.reviewer_is_deleted),
    rating: Number(row.rating),
    comment: row.comment ?? null,
    status: row.status,
    hidden_reason: row.hidden_reason ?? null,
    admin_note: row.admin_note ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * جلب قائمة التقييمات للوحة الإدارة عبر دالة RPC موحدة وإحصائيات متوازية
 */
export async function fetchAdminReviews(
  params: FetchAdminReviewsParams = {}
): Promise<FetchAdminReviewsResult> {
  try {
    const access = await getCachedAdminAccess();
    if (!access.ok) {
      return EMPTY_RESULT;
    }

    const supabase = access.supabase;

    const rawPage = Number(params.page);
    const requestedPage =
      Number.isInteger(rawPage) && rawPage >= 1
        ? Math.min(rawPage, MAX_PAGE)
        : 1;

    const statusFilter: ReviewStatus | null =
      params.status === "published" || params.status === "hidden"
        ? params.status
        : null;

    const ratingNumber = Number(params.rating);
    const ratingFilter =
      Number.isInteger(ratingNumber) && ratingNumber >= 1 && ratingNumber <= 5
        ? ratingNumber
        : null;

    const queryTerm = params.q?.trim().slice(0, MAX_QUERY_LENGTH) || null;

    const [publishedRes, hiddenRes, rpcRes] = await Promise.all([
      supabase
        .from("technician_reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("technician_reviews")
        .select("id", { count: "exact", head: true })
        .eq("status", "hidden"),
      supabase.rpc("admin_list_reviews", {
        p_status: statusFilter,
        p_rating: ratingFilter,
        p_q: queryTerm,
        p_limit: PAGE_SIZE,
        p_offset: (requestedPage - 1) * PAGE_SIZE,
      }),
    ]);

    if (publishedRes.error) {
      console.error(
        "Error counting published reviews:",
        publishedRes.error.message
      );
    }
    if (hiddenRes.error) {
      console.error("Error counting hidden reviews:", hiddenRes.error.message);
    }

    const publishedCount = publishedRes.count ?? 0;
    const hiddenCount = hiddenRes.count ?? 0;
    const stats: ReviewsStats = {
      total: publishedCount + hiddenCount,
      published: publishedCount,
      hidden: hiddenCount,
    };

    if (rpcRes.error) {
      console.error("Error fetching admin reviews:", rpcRes.error.message);
      return {
        ...EMPTY_RESULT,
        stats,
      };
    }

    let rows = (rpcRes.data ?? []) as AdminReviewRpcRow[];
    let totalFiltered =
      rows.length > 0 ? Number(rows[0]?.total_count ?? 0) : 0;

    if (rows.length === 0 && requestedPage > 1) {
      const probeRes = await supabase.rpc("admin_list_reviews", {
        p_status: statusFilter,
        p_rating: ratingFilter,
        p_q: queryTerm,
        p_limit: 1,
        p_offset: 0,
      });

      if (probeRes.error) {
        console.error(
          "Error probing admin reviews total count:",
          probeRes.error.message
        );
        return {
          ...EMPTY_RESULT,
          stats,
        };
      }

      const probeRows = (probeRes.data ?? []) as AdminReviewRpcRow[];
      totalFiltered =
        probeRows.length > 0 ? Number(probeRows[0]?.total_count ?? 0) : 0;

      if (totalFiltered > 0) {
        const clampedTotalPages = Math.max(
          1,
          Math.ceil(totalFiltered / PAGE_SIZE)
        );
        const clampedPage = Math.min(requestedPage, clampedTotalPages);
        const clampedRes = await supabase.rpc("admin_list_reviews", {
          p_status: statusFilter,
          p_rating: ratingFilter,
          p_q: queryTerm,
          p_limit: PAGE_SIZE,
          p_offset: (clampedPage - 1) * PAGE_SIZE,
        });

        if (clampedRes.error) {
          console.error(
            "Error fetching clamped admin reviews page:",
            clampedRes.error.message
          );
          return {
            ...EMPTY_RESULT,
            stats,
          };
        }

        rows = (clampedRes.data ?? []) as AdminReviewRpcRow[];
        if (rows.length > 0) {
          totalFiltered = Number(rows[0]?.total_count ?? totalFiltered);
        }
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    const currentPage =
      totalFiltered === 0 ? 1 : Math.min(requestedPage, totalPages);

    const mappedReviews = rows.map(mapRpcRow);
    const trimmedPinnedId = params.pinnedId?.trim();
    let pinnedReview: AdminReviewItem | null = null;

    if (
      trimmedPinnedId &&
      isValidUuid(trimmedPinnedId) &&
      !mappedReviews.some((r) => r.id === trimmedPinnedId)
    ) {
      const { data: pinnedData, error: pinnedError } = await supabase
        .from("technician_reviews")
        .select(
          "id, technician_id, user_id, rating, comment, status, hidden_reason, admin_note, created_at, updated_at, technicians(full_name, categories(slug)), client_profiles(full_name, email, is_banned, is_deleted)"
        )
        .eq("id", trimmedPinnedId)
        .maybeSingle();

      if (pinnedError) {
        console.error("Error fetching pinned review:", pinnedError.message);
      } else if (pinnedData) {
        pinnedReview = mapPinnedRow(pinnedData as unknown as RawPinnedReviewRow);
      }
    }

    return {
      reviews: mappedReviews,
      pinnedReview,
      stats,
      totalFiltered,
      currentPage,
      pageSize: PAGE_SIZE,
    };
  } catch (err) {
    console.error("Exception in fetchAdminReviews:", err);
    return EMPTY_RESULT;
  }
}
