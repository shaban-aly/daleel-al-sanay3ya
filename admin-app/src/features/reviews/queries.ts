import { verifyAdminAccess } from "@/features/auth/queries";
import { chunkArray } from "@/lib/utils";
import type {
  AdminReviewItem,
  FetchAdminReviewsParams,
  FetchAdminReviewsResult,
  ReviewStatus,
  ReviewsStats,
} from "./types";

const PAGE_SIZE = 15;
const QUERY_LIMIT = 500;
const IN_BATCH_SIZE = 100;

interface RawReviewRow {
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
}

interface RawTechnicianRow {
  id: string;
  full_name: string;
  category_id: string;
}

interface RawCategoryRow {
  id: string;
  slug: string;
}

interface RawClientProfileRow {
  user_id: string;
  full_name: string;
  email: string;
  is_banned: boolean;
  is_deleted: boolean;
}

const EMPTY_RESULT: FetchAdminReviewsResult = {
  reviews: [],
  stats: { total: 0, published: 0, hidden: 0 },
  totalFiltered: 0,
  currentPage: 1,
  pageSize: PAGE_SIZE,
};

/**
 * جلب قائمة التقييمات للوحة الإدارة مع بيانات الصنايعية والعملاء والإحصائيات والفلاتر
 */
export async function fetchAdminReviews(
  params: FetchAdminReviewsParams = {}
): Promise<FetchAdminReviewsResult> {
  try {
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return EMPTY_RESULT;
    }

    const supabase = access.supabase;

    const { data: rawReviews, error: reviewsError } = await supabase
      .from("technician_reviews")
      .select(
        "id, technician_id, user_id, rating, comment, status, hidden_reason, admin_note, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(QUERY_LIMIT);

    if (reviewsError) {
      console.error("Error fetching admin reviews:", reviewsError.message);
      return EMPTY_RESULT;
    }

    const reviewRows = (rawReviews ?? []) as RawReviewRow[];
    if (reviewRows.length === 0) {
      return EMPTY_RESULT;
    }

    const techIds = Array.from(new Set(reviewRows.map((r) => r.technician_id)));
    const userIds = Array.from(new Set(reviewRows.map((r) => r.user_id)));

    const [techBatches, profileBatches] = await Promise.all([
      Promise.all(
        chunkArray(techIds, IN_BATCH_SIZE).map((batch) =>
          supabase
            .from("technicians")
            .select("id, full_name, category_id")
            .in("id", batch)
            .limit(IN_BATCH_SIZE)
        )
      ),
      Promise.all(
        chunkArray(userIds, IN_BATCH_SIZE).map((batch) =>
          supabase
            .from("client_profiles")
            .select("user_id, full_name, email, is_banned, is_deleted")
            .in("user_id", batch)
            .limit(IN_BATCH_SIZE)
        )
      ),
    ]);

    const techRows: RawTechnicianRow[] = [];
    for (const res of techBatches) {
      if (res.error) {
        console.error("Error fetching technicians for reviews:", res.error.message);
        continue;
      }
      techRows.push(...((res.data ?? []) as RawTechnicianRow[]));
    }

    const categoryIds = Array.from(
      new Set(techRows.map((t) => t.category_id).filter(Boolean))
    );

    const catMap = new Map<string, string>();
    if (categoryIds.length > 0) {
      const catBatches = await Promise.all(
        chunkArray(categoryIds, IN_BATCH_SIZE).map((batch) =>
          supabase
            .from("categories")
            .select("id, slug")
            .in("id", batch)
            .limit(IN_BATCH_SIZE)
        )
      );
      for (const res of catBatches) {
        if (res.error) {
          console.error("Error fetching categories for reviews:", res.error.message);
          continue;
        }
        for (const cat of (res.data ?? []) as RawCategoryRow[]) {
          catMap.set(cat.id, cat.slug);
        }
      }
    }

    const techMap = new Map<string, { full_name: string; category_slug: string | null }>();
    for (const tech of techRows) {
      techMap.set(tech.id, {
        full_name: tech.full_name,
        category_slug: catMap.get(tech.category_id) ?? null,
      });
    }

    const profileMap = new Map<string, RawClientProfileRow>();
    for (const res of profileBatches) {
      if (res.error) {
        console.error(
          "Error fetching client profiles for reviews:",
          res.error.message
        );
        continue;
      }
      for (const profile of (res.data ?? []) as RawClientProfileRow[]) {
        profileMap.set(profile.user_id, profile);
      }
    }

    const allItems: AdminReviewItem[] = reviewRows.map((row) => {
      const tech = techMap.get(row.technician_id);
      const profile = profileMap.get(row.user_id);

      return {
        id: row.id,
        technician_id: row.technician_id,
        technician_name: tech?.full_name ?? "صنايعي غير معروف",
        category_slug: tech?.category_slug ?? null,
        user_id: row.user_id,
        reviewer_name: profile?.full_name ?? "عميل غير معروف",
        reviewer_email: profile?.email ?? "",
        reviewer_is_banned: Boolean(profile?.is_banned),
        reviewer_is_deleted: Boolean(profile?.is_deleted),
        rating: row.rating,
        comment: row.comment,
        status: row.status,
        hidden_reason: row.hidden_reason,
        admin_note: row.admin_note,
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    const stats: ReviewsStats = {
      total: allItems.length,
      published: allItems.filter((item) => item.status === "published").length,
      hidden: allItems.filter((item) => item.status === "hidden").length,
    };

    const statusFilter =
      params.status === "published" || params.status === "hidden"
        ? params.status
        : "all";
    const ratingNumber = Number(params.rating);
    const ratingFilter =
      Number.isInteger(ratingNumber) && ratingNumber >= 1 && ratingNumber <= 5
        ? ratingNumber
        : null;
    const queryTerm = params.q?.trim().toLowerCase() ?? "";

    const filtered = allItems.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (ratingFilter !== null && item.rating !== ratingFilter) return false;
      if (!queryTerm) return true;

      return (
        item.reviewer_name.toLowerCase().includes(queryTerm) ||
        item.reviewer_email.toLowerCase().includes(queryTerm) ||
        item.technician_name.toLowerCase().includes(queryTerm) ||
        (item.comment ?? "").toLowerCase().includes(queryTerm)
      );
    });

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    const requestedPage = Number(params.page) || 1;
    const currentPage = Math.max(1, Math.min(requestedPage, totalPages));
    const startIdx = (currentPage - 1) * PAGE_SIZE;

    return {
      reviews: filtered.slice(startIdx, startIdx + PAGE_SIZE),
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
