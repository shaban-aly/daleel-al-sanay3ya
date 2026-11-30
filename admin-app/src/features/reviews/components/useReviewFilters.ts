"use client";

import * as React from "react";
import { useModalError, useUrlState } from "@/lib/hooks";
import type {
  AdminReviewItem,
  FetchAdminReviewsResult,
  ReviewRatingFilter,
  ReviewStatusFilter,
} from "../types";

const VALID_STATUSES: ReadonlyArray<ReviewStatusFilter> = [
  "all",
  "published",
  "hidden",
];
const VALID_RATINGS: ReadonlyArray<ReviewRatingFilter> = [
  "all",
  "5",
  "4",
  "3",
  "2",
  "1",
];
const emptySubscribe = () => () => {};

export interface InitialReviewFilterProps {
  initialStatus?: string;
  initialRating?: string;
  initialQuery?: string;
  initialModal?: string;
  initialModalId?: string;
}

export function useReviewFilters(
  initialData: FetchAdminReviewsResult,
  initialProps: InitialReviewFilterProps
) {
  const {
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal: urlModal,
    activeId: urlId,
  } = useUrlState();

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<AdminReviewItem>>
  >({});
  const [deletedIds, setDeletedIds] = React.useState<string[]>([]);
  const [prevInitialData, setPrevInitialData] = React.useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setOverrides({});
    setDeletedIds([]);
  }

  const rawStatus = (
    isHydrated
      ? getParam("status")
      : (initialProps.initialStatus ?? getParam("status"))
  ) as ReviewStatusFilter;
  const activeStatus: ReviewStatusFilter = VALID_STATUSES.includes(rawStatus)
    ? rawStatus
    : "all";

  const rawRating = (
    isHydrated
      ? getParam("rating")
      : (initialProps.initialRating ?? getParam("rating"))
  ) as ReviewRatingFilter;
  const activeRating: ReviewRatingFilter = VALID_RATINGS.includes(rawRating)
    ? rawRating
    : "all";

  const urlQ = isHydrated
    ? getParam("q")
    : (initialProps.initialQuery ?? getParam("q"));
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;

  const activeModal = isHydrated
    ? urlModal
    : (initialProps.initialModal ?? urlModal);
  const activeId = isHydrated
    ? urlId
    : (initialProps.initialModalId ?? urlId);
  const { modalError, setModalError } = useModalError(activeModal, activeId);

  React.useEffect(() => {
    if (draftQuery === null) return;
    const timer = setTimeout(() => {
      const trimmed = draftQuery.trim() || null;
      if (trimmed !== (urlQ || null)) {
        setParams({ q: trimmed, page: null });
      }
      setDraftQuery(null);
    }, 300);
    return () => clearTimeout(timer);
  }, [draftQuery, urlQ, setParams]);

  const reviews = React.useMemo(
    () =>
      initialData.reviews
        .filter((item) => !deletedIds.includes(item.id))
        .map((item) =>
          overrides[item.id] ? { ...item, ...overrides[item.id] } : item
        ),
    [initialData.reviews, overrides, deletedIds]
  );

  const selectedReview = React.useMemo<AdminReviewItem | null>(() => {
    if (activeModal !== "view" || !activeId) return null;
    const fromPage = reviews.find((r) => r.id === activeId);
    if (fromPage) return fromPage;
    const pinned = initialData.pinnedReview;
    if (pinned && pinned.id === activeId && !deletedIds.includes(pinned.id)) {
      return overrides[pinned.id]
        ? { ...pinned, ...overrides[pinned.id] }
        : pinned;
    }
    return null;
  }, [
    activeModal,
    activeId,
    reviews,
    initialData.pinnedReview,
    deletedIds,
    overrides,
  ]);

  const totalPages = Math.ceil(
    initialData.totalFiltered / initialData.pageSize
  );

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const applyOverride = React.useCallback(
    (reviewId: string, updated: Partial<AdminReviewItem>) => {
      setOverrides((prev) => ({
        ...prev,
        [reviewId]: { ...prev[reviewId], ...updated },
      }));
    },
    []
  );

  const markDeleted = React.useCallback((reviewId: string) => {
    setDeletedIds((prev) =>
      prev.includes(reviewId) ? prev : [...prev, reviewId]
    );
  }, []);

  return {
    activeStatus,
    activeRating,
    searchQuery,
    setDraftQuery,
    activeModal,
    modalError,
    setModalError,
    reviews,
    selectedReview,
    totalPages,
    setParam,
    setParams,
    openModal,
    handleCloseModal,
    applyOverride,
    markDeleted,
  };
}
