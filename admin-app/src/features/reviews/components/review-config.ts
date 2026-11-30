import type { ReviewStatus } from "../types";

export const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; badgeClass: string }
> = {
  published: {
    label: "منشور",
    badgeClass: "bg-action text-on-action",
  },
  hidden: {
    label: "مخفي",
    badgeClass: "bg-danger text-on-danger",
  },
};

export { formatAdminDate as formatReviewDate } from "@/lib/utils";
