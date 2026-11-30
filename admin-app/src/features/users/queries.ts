import {
  getCachedAdminAccess,
  type AdminSupabaseClient,
} from "@/features/auth/queries";
import { isValidUuid } from "@/lib/utils";
import type {
  AdminClientUser,
  ClientAuthProvider,
  ClientProviderFilter,
  ClientUserFilter,
  ClientUsersStats,
  FetchAdminClientUsersParams,
  FetchAdminClientUsersResult,
} from "./types";

const PAGE_SIZE = 15;
const MAX_PAGE = 100_000;
const MAX_QUERY_LENGTH = 200;

interface RawClientProfileRow {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  auth_provider: ClientAuthProvider;
  profile_completed: boolean;
  is_banned: boolean;
  banned_reason: string | null;
  banned_at: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
}

interface RawUserReviewCountRow {
  user_id: string;
  reviews_count: number | string;
}

const EMPTY_RESULT: FetchAdminClientUsersResult = {
  users: [],
  pinnedUser: null,
  stats: { total: 0, active: 0, banned: 0, incomplete: 0, deleted: 0 },
  totalFiltered: 0,
  currentPage: 1,
  pageSize: PAGE_SIZE,
};

const CLIENT_PROFILE_COLUMNS =
  "user_id, full_name, email, phone, auth_provider, profile_completed, is_banned, banned_reason, banned_at, is_deleted, deleted_at, created_at";

async function fetchPinnedClientUser(
  supabase: AdminSupabaseClient,
  pinnedId: string | undefined,
  existingUsers: AdminClientUser[]
): Promise<AdminClientUser | null> {
  const trimmedId = pinnedId?.trim();
  if (
    !trimmedId ||
    !isValidUuid(trimmedId) ||
    existingUsers.some((u) => u.user_id === trimmedId)
  ) {
    return null;
  }

  const { data: pinnedRow, error: pinnedError } = await supabase
    .from("client_profiles")
    .select(CLIENT_PROFILE_COLUMNS)
    .eq("user_id", trimmedId)
    .maybeSingle();

  if (pinnedError) {
    console.error("Error fetching pinned client user:", pinnedError.message);
    return null;
  }
  if (!pinnedRow) return null;

  const { data: countRows, error: countError } = await supabase.rpc(
    "admin_count_user_reviews",
    { p_user_ids: [trimmedId] }
  );
  if (countError) {
    console.error("Error counting pinned user reviews:", countError.message);
  }
  const firstCount = ((countRows ?? []) as RawUserReviewCountRow[])[0];

  return {
    ...(pinnedRow as RawClientProfileRow),
    reviews_count: Number(firstCount?.reviews_count ?? 0),
  };
}

/**
 * تهريب المحارف الخاصة في PostgREST .or() و أنماط ILIKE لمنع أخطاء الصياغة والبحث الواسع غير المقصود
 */
function escapePostgrestIlikeTerm(term: string): string {
  return term
    .replace(/[\\_%]/g, "\\$&")
    .replace(/[,()*"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildFilteredClientProfilesQuery(
  supabase: AdminSupabaseClient,
  statusFilter: ClientUserFilter,
  providerFilter: ClientProviderFilter,
  escapedQuery: string
) {
  let query = supabase
    .from("client_profiles")
    .select(CLIENT_PROFILE_COLUMNS, { count: "exact" });

  if (statusFilter === "deleted") {
    query = query.eq("is_deleted", true);
  } else {
    query = query.eq("is_deleted", false);
    if (statusFilter === "banned") {
      query = query.eq("is_banned", true);
    } else if (statusFilter === "incomplete") {
      query = query.eq("is_banned", false).eq("profile_completed", false);
    } else if (statusFilter === "active") {
      query = query.eq("is_banned", false).eq("profile_completed", true);
    }
  }

  if (providerFilter === "email" || providerFilter === "google") {
    query = query.eq("auth_provider", providerFilter);
  }

  if (escapedQuery) {
    query = query.or(
      `full_name.ilike.%${escapedQuery}%,email.ilike.%${escapedQuery}%,phone.ilike.%${escapedQuery}%,banned_reason.ilike.%${escapedQuery}%`
    );
  }

  return query
    .order("created_at", { ascending: false })
    .order("user_id", { ascending: false });
}

/**
 * جلب قائمة العملاء المسجلين للوحة الإدارة مع الإحصائيات والفلترة والترقيم على مستوى قاعدة البيانات
 */
export async function fetchAdminClientUsers(
  params: FetchAdminClientUsersParams = {}
): Promise<FetchAdminClientUsersResult> {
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

    const statusFilter: ClientUserFilter =
      params.status === "active" ||
      params.status === "banned" ||
      params.status === "incomplete" ||
      params.status === "deleted"
        ? params.status
        : "all";

    const providerFilter: ClientProviderFilter =
      params.provider === "email" || params.provider === "google"
        ? params.provider
        : "all";

    const queryTerm = (params.q?.trim() ?? "").slice(0, MAX_QUERY_LENGTH);
    const hasRawSearch = queryTerm.length > 0;
    const escapedQuery = escapePostgrestIlikeTerm(queryTerm);
    const startIdx = (requestedPage - 1) * PAGE_SIZE;

    const statsQueries = [
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", false)
        .eq("is_banned", false)
        .eq("profile_completed", true),
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", false)
        .eq("is_banned", true),
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", false)
        .eq("is_banned", false)
        .eq("profile_completed", false),
      supabase
        .from("client_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_deleted", true),
    ] as const;

    if (hasRawSearch && !escapedQuery) {
      const [activeRes, bannedRes, incompleteRes, deletedRes] =
        await Promise.all(statsQueries);

      if (activeRes.error) {
        console.error("Error counting active clients:", activeRes.error.message);
      }
      if (bannedRes.error) {
        console.error("Error counting banned clients:", bannedRes.error.message);
      }
      if (incompleteRes.error) {
        console.error(
          "Error counting incomplete clients:",
          incompleteRes.error.message
        );
      }
      if (deletedRes.error) {
        console.error(
          "Error counting deleted clients:",
          deletedRes.error.message
        );
      }

      const activeCount = activeRes.count ?? 0;
      const bannedCount = bannedRes.count ?? 0;
      const incompleteCount = incompleteRes.count ?? 0;
      const deletedCount = deletedRes.count ?? 0;

      return {
        users: [],
        pinnedUser: await fetchPinnedClientUser(supabase, params.pinnedId, []),
        stats: {
          total: activeCount + bannedCount + incompleteCount,
          active: activeCount,
          banned: bannedCount,
          incomplete: incompleteCount,
          deleted: deletedCount,
        },
        totalFiltered: 0,
        currentPage: 1,
        pageSize: PAGE_SIZE,
      };
    }

    const [activeRes, bannedRes, incompleteRes, deletedRes, pageRes] =
      await Promise.all([
        ...statsQueries,
        buildFilteredClientProfilesQuery(
          supabase,
          statusFilter,
          providerFilter,
          escapedQuery
        ).range(startIdx, startIdx + PAGE_SIZE - 1),
      ]);

    if (activeRes.error) {
      console.error("Error counting active clients:", activeRes.error.message);
    }
    if (bannedRes.error) {
      console.error("Error counting banned clients:", bannedRes.error.message);
    }
    if (incompleteRes.error) {
      console.error(
        "Error counting incomplete clients:",
        incompleteRes.error.message
      );
    }
    if (deletedRes.error) {
      console.error(
        "Error counting deleted clients:",
        deletedRes.error.message
      );
    }

    const activeCount = activeRes.count ?? 0;
    const bannedCount = bannedRes.count ?? 0;
    const incompleteCount = incompleteRes.count ?? 0;
    const deletedCount = deletedRes.count ?? 0;

    const stats: ClientUsersStats = {
      total: activeCount + bannedCount + incompleteCount,
      active: activeCount,
      banned: bannedCount,
      incomplete: incompleteCount,
      deleted: deletedCount,
    };

    if (pageRes.error) {
      console.error("Error fetching client profiles:", pageRes.error.message);
      return {
        ...EMPTY_RESULT,
        stats,
      };
    }

    const totalFiltered = pageRes.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    let currentPage = totalFiltered === 0 ? 1 : requestedPage;
    let profileRows = (pageRes.data ?? []) as RawClientProfileRow[];

    if (totalFiltered > 0 && requestedPage > totalPages) {
      currentPage = totalPages;
      const clampedStart = (currentPage - 1) * PAGE_SIZE;
      const clampedRes = await buildFilteredClientProfilesQuery(
        supabase,
        statusFilter,
        providerFilter,
        escapedQuery
      ).range(clampedStart, clampedStart + PAGE_SIZE - 1);

      if (clampedRes.error) {
        console.error(
          "Error fetching clamped client profiles page:",
          clampedRes.error.message
        );
        return {
          ...EMPTY_RESULT,
          stats,
        };
      }

      profileRows = (clampedRes.data ?? []) as RawClientProfileRow[];
    }

    const reviewCounts = new Map<string, number>();
    if (profileRows.length > 0) {
      const pageUserIds = profileRows.map((p) => p.user_id);
      const { data: reviewCountRows, error: reviewCountError } =
        await supabase.rpc("admin_count_user_reviews", {
          p_user_ids: pageUserIds,
        });

      if (reviewCountError) {
        console.error(
          "Error counting user reviews:",
          reviewCountError.message
        );
      } else {
        for (const row of (reviewCountRows ?? []) as RawUserReviewCountRow[]) {
          reviewCounts.set(row.user_id, Number(row.reviews_count ?? 0));
        }
      }
    }

    const users: AdminClientUser[] = profileRows.map((row) => ({
      ...row,
      reviews_count: reviewCounts.get(row.user_id) ?? 0,
    }));

    const pinnedUser = await fetchPinnedClientUser(
      supabase,
      params.pinnedId,
      users
    );

    return {
      users,
      pinnedUser,
      stats,
      totalFiltered,
      currentPage,
      pageSize: PAGE_SIZE,
    };
  } catch (err) {
    console.error("Exception in fetchAdminClientUsers:", err);
    return EMPTY_RESULT;
  }
}
