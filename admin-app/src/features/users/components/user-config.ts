import type { AdminClientUser } from "../types";

export type DerivedUserStatus = "active" | "banned" | "incomplete" | "deleted";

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
  incomplete: {
    label: "غير مكتمل",
    badgeClass: "bg-warning text-on-warning",
  },
  deleted: {
    label: "محذوف",
    badgeClass: "bg-elevated text-muted-foreground border border-border-strong",
  },
};

export function getUserDerivedStatus(user: AdminClientUser): DerivedUserStatus {
  if (user.is_deleted) return "deleted";
  if (user.is_banned) return "banned";
  if (!user.profile_completed) return "incomplete";
  return "active";
}

export function formatUserDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}
