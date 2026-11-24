import type { ContactMessageStatus } from "../types";

export const MESSAGE_STATUS_META: Record<
  ContactMessageStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "جديدة",
    badgeClass: "bg-warning text-on-warning",
  },
  read: {
    label: "مقروءة",
    badgeClass: "bg-accent text-on-accent",
  },
  replied: {
    label: "تم الرد",
    badgeClass: "bg-action text-on-action",
  },
  archived: {
    label: "مؤرشفة",
    badgeClass: "bg-elevated text-muted-foreground border border-border-strong",
  },
};

export function formatMessageDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}
