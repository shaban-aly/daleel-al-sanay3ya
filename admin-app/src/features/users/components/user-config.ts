import type { AdminClientUser } from "../types";

export type DerivedUserStatus = "active" | "banned" | "deleted";

export const USER_STATUS_META: Record<
  DerivedUserStatus,
  { label: string; badgeClass: string }
> = {
  active: {
    label: "نشط",
    badgeClass: "bg-action text-on-action",
  },
  banned: {
    label: "محظور",
    badgeClass: "bg-danger text-on-danger",
  },
  deleted: {
    label: "محذوف",
    badgeClass: "bg-elevated text-muted-foreground border border-border-strong",
  },
};

export function getUserDerivedStatus(user: AdminClientUser): DerivedUserStatus {
  if (user.is_deleted) return "deleted";
  if (user.is_banned) return "banned";
  return "active";
}

export { formatAdminDate as formatUserDate } from "@/lib/utils";
