import type { ReviewStatus } from "./types";

export const MAX_REASON_LENGTH = 500;
export const VALID_REVIEW_STATUSES: ReadonlyArray<ReviewStatus> = [
  "published",
  "hidden",
];
