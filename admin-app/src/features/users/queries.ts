import {
  verifyAdminAccess,
  type AdminSupabaseClient,
} from "@/features/auth/queries";
import { chunkArray } from "@/lib/utils";
import type {
  AdminClientUser,
  ClientAuthProvider,
  ClientUsersStats,
  FetchAdminClientUsersParams,
  FetchAdminClientUsersResult,
} from "./types";

const PAGE_SIZE = 15;
const QUERY_LIMIT = 500;
const IN_BATCH_SIZE = 100;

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

interface RawReviewAuthorRow {
  user_id: string;
}

interface RawExcludedUserRow {
  user_id: string | null;
}

const EMPTY_RESULT: FetchAdminClientUsersResult = {
  users: [],
  stats: { total: 0, active: 0, banned: 0, incomplete: 0, deleted: 0 },
  totalFiltered: 0,
  currentPage: 1,
  pageSize: PAGE_SIZE,
};

/**
 * جلب معرفات الحسابات الإدارية وحسابات الصنايعية لاستبعادها من إحصاءات وقائمة العملاء (Fail-Closed)
 */
export async function fetchExcludedClientUserIds(
  supabase: AdminSupabaseClient
): Promise<{ excludedIds: Set<string>; error?: string }> {
  const [adminRes, techRes] = await Promise.all([
    supabase.from("admin_users").select("user_id").limit(1000),
    supabase
      .from("technicians")
      .select("user_id")
      .not("user_id", "is", null)
      .limit(5000),
  ]);

  if (adminRes.error) {
    console.error(
      "Error fetching admin user IDs for client isolation:",
      adminRes.error.message
    );
    return {
      excludedIds: new Set<string>(),
      error: "تعذر جلب معرفات حسابات الإدارة",
    };
  }

  if (techRes.error) {
    console.error(
      "Error fetching technician user IDs for client isolation:",
      techRes.error.message
    );
    return {
      excludedIds: new Set<string>(),
      error: "تعذر جلب معرفات حسابات الصنايعية",
    };
  }

  const excludedIds = new Set<string>();
  for (const row of (adminRes.data ?? []) as RawExcludedUserRow[]) {
    if (row.user_id) excludedIds.add(row.user_id);
  }
  for (const row of (techRes.data ?? []) as RawExcludedUserRow[]) {
    if (row.user_id) excludedIds.add(row.user_id);
  }

  return { excludedIds };
}

/**
 * جلب قائمة العملاء المسجلين للوحة الإدارة مع عدد تقييمات كل عميل والإحصائيات والفلاتر
 */
export async function fetchAdminClientUsers(
  params: FetchAdminClientUsersParams = {}
): Promise<FetchAdminClientUsersResult> {
  try {
    const access = await verifyAdminAccess();
    if (!access.ok) {
      return EMPTY_RESULT;
    }

    const supabase = access.supabase;

    const [profilesRes, excludedRes] = await Promise.all([
      supabase
        .from("client_profiles")
        .select(
          "user_id, full_name, email, phone, auth_provider, profile_completed, is_banned, banned_reason, banned_at, is_deleted, deleted_at, created_at"
        )
        .order("created_at", { ascending: false })
        .order("user_id", { ascending: false })
        .limit(QUERY_LIMIT),
      fetchExcludedClientUserIds(supabase),
    ]);

    if (profilesRes.error) {
      console.error(
        "Error fetching client profiles:",
        profilesRes.error.message
      );
      return EMPTY_RESULT;
    }

    if (excludedRes.error) {
      return EMPTY_RESULT;
    }

    const profileRows = (
      (profilesRes.data ?? []) as RawClientProfileRow[]
    ).filter((row) => !excludedRes.excludedIds.has(row.user_id));

    if (profileRows.length === 0) {
      return EMPTY_RESULT;
    }

    const userIds = profileRows.map((p) => p.user_id);
    const reviewBatches = await Promise.all(
      chunkArray(userIds, IN_BATCH_SIZE).map((batch) =>
        supabase
          .from("technician_reviews")
          .select("user_id")
          .in("user_id", batch)
          .limit(5000)
      )
    );

    const reviewCounts = new Map<string, number>();
    for (const res of reviewBatches) {
      if (res.error) {
        console.error("Error counting user reviews:", res.error.message);
        continue;
      }
      for (const row of (res.data ?? []) as RawReviewAuthorRow[]) {
        reviewCounts.set(row.user_id, (reviewCounts.get(row.user_id) ?? 0) + 1);
      }
    }

    const allUsers: AdminClientUser[] = profileRows.map((row) => ({
      ...row,
      reviews_count: reviewCounts.get(row.user_id) ?? 0,
    }));

    const stats: ClientUsersStats = {
      total: allUsers.filter((u) => !u.is_deleted).length,
      active: allUsers.filter(
        (u) => !u.is_deleted && !u.is_banned && u.profile_completed
      ).length,
      banned: allUsers.filter((u) => !u.is_deleted && u.is_banned).length,
      incomplete: allUsers.filter(
        (u) => !u.is_deleted && !u.is_banned && !u.profile_completed
      ).length,
      deleted: allUsers.filter((u) => u.is_deleted).length,
    };

    const statusFilter =
      params.status === "active" ||
      params.status === "banned" ||
      params.status === "incomplete" ||
      params.status === "deleted"
        ? params.status
        : "all";

    const providerFilter =
      params.provider === "email" || params.provider === "google"
        ? params.provider
        : "all";

    const queryTerm = params.q?.trim().toLowerCase() ?? "";

    const filtered = allUsers.filter((user) => {
      if (statusFilter === "all" && user.is_deleted) return false;
      if (statusFilter === "deleted" && !user.is_deleted) return false;
      if (statusFilter === "banned" && (user.is_deleted || !user.is_banned)) {
        return false;
      }
      if (
        statusFilter === "incomplete" &&
        (user.is_deleted || user.is_banned || user.profile_completed)
      ) {
        return false;
      }
      if (
        statusFilter === "active" &&
        (user.is_deleted || user.is_banned || !user.profile_completed)
      ) {
        return false;
      }

      if (providerFilter !== "all" && user.auth_provider !== providerFilter) {
        return false;
      }

      if (!queryTerm) return true;

      return (
        user.full_name.toLowerCase().includes(queryTerm) ||
        user.email.toLowerCase().includes(queryTerm) ||
        (user.phone ?? "").toLowerCase().includes(queryTerm) ||
        (user.banned_reason ?? "").toLowerCase().includes(queryTerm)
      );
    });

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    const requestedPage = Number(params.page) || 1;
    const currentPage = Math.max(1, Math.min(requestedPage, totalPages));
    const startIdx = (currentPage - 1) * PAGE_SIZE;

    return {
      users: filtered.slice(startIdx, startIdx + PAGE_SIZE),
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
