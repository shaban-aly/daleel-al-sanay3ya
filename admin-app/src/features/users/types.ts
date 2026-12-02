import type { ActionResult } from "@/lib/actions";

export type ClientAuthProvider = "email" | "google";

export type ClientUserFilter =
  | "all"
  | "active"
  | "banned"
  | "incomplete"
  | "deleted"
  | "auth_pending";

export type ClientProviderFilter = "all" | "email" | "google";

export type PendingAuthTypeFilter =
  | "all"
  | "technician"
  | "client"
  | "unknown";

export type PendingAuthStatusFilter =
  | "all"
  | "unconfirmed"
  | "confirmed_incomplete";

export type PendingAuthPortalIntent = "technician" | "client" | "unknown";

export interface AdminClientUser {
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
  reviews_count: number;
}

export interface ClientUsersStats {
  total: number;
  active: number;
  banned: number;
  incomplete: number;
  deleted: number;
  authPending: number;
}

export interface PendingAuthAccount {
  user_id: string;
  email: string;
  full_name: string | null;
  auth_provider: ClientAuthProvider;
  portal_intent: PendingAuthPortalIntent;
  email_confirmed: boolean;
  email_confirmed_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
}

export interface PendingAuthStats {
  total: number;
  unconfirmed: number;
  confirmedIncomplete: number;
}

export interface FetchPendingAuthAccountsParams {
  type?: string;
  authStatus?: string;
  q?: string;
  page?: number;
}

export interface FetchPendingAuthAccountsResult {
  accounts: PendingAuthAccount[];
  stats: PendingAuthStats;
  totalFiltered: number;
  currentPage: number;
  pageSize: number;
}

export interface FetchAdminClientUsersParams {
  status?: string;
  provider?: string;
  q?: string;
  page?: number;
  pinnedId?: string;
}

export interface FetchAdminClientUsersResult {
  users: AdminClientUser[];
  pinnedUser?: AdminClientUser | null;
  stats: ClientUsersStats;
  totalFiltered: number;
  currentPage: number;
  pageSize: number;
}

export type UserActionResult<T = void> = ActionResult<T>;
