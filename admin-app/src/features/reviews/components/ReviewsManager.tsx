"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
import { ReviewsToolbar } from "./ReviewsToolbar";
import { ReviewsTable } from "./ReviewsTable";
import { ReviewDetailsModal } from "./ReviewDetailsModal";
import {
  toggleReviewVisibilityAction,
  updateReviewNoteAction,
  deleteReviewAdminAction,
} from "../actions";
import type {
  AdminReviewItem,
  FetchAdminReviewsResult,
  ReviewRatingFilter,
  ReviewStatus,
  ReviewStatusFilter,
} from "../types";

const VALID_STATUSES: ReadonlyArray<ReviewStatusFilter> = ["all", "published", "hidden"];
const VALID_RATINGS: ReadonlyArray<ReviewRatingFilter> = ["all", "5", "4", "3", "2", "1"];

export interface ReviewsManagerProps {
  initialData: FetchAdminReviewsResult;
}

export const ReviewsManager: React.FC<ReviewsManagerProps> = ({
  initialData,
}) => {
  const router = useRouter();
  const { getParam, setParam, setParams, openModal, closeModal, activeModal, activeId } =
    useUrlState();

  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<AdminReviewItem>>
  >({});
  const [deletedIds, setDeletedIds] = React.useState<string[]>([]);

  const rawStatus = getParam("status") as ReviewStatusFilter;
  const activeStatus: ReviewStatusFilter = VALID_STATUSES.includes(rawStatus)
    ? rawStatus
    : "all";

  const rawRating = getParam("rating") as ReviewRatingFilter;
  const activeRating: ReviewRatingFilter = VALID_RATINGS.includes(rawRating)
    ? rawRating
    : "all";

  const urlQ = getParam("q");
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;
  const [processingId, setProcessingId] = React.useState<string | null>(null);
  const currentModalKey = `${activeModal}:${activeId}`;
  const [modalErrorState, setModalErrorState] = React.useState<{
    key: string;
    message: string;
  } | null>(null);
  const modalError =
    modalErrorState && modalErrorState.key === currentModalKey
      ? modalErrorState.message
      : null;
  const setModalError = React.useCallback(
    (message: string | null) => {
      setModalErrorState(message ? { key: currentModalKey, message } : null);
    },
    [currentModalKey]
  );
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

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

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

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
    if (activeModal === "view" && activeId) {
      return reviews.find((r) => r.id === activeId) ?? null;
    }
    return null;
  }, [activeModal, activeId, reviews]);

  const totalPages = Math.ceil(initialData.totalFiltered / initialData.pageSize);

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const handleToggleVisibility = async (input: {
    reviewId: string;
    nextStatus: ReviewStatus;
    hiddenReason?: string;
    adminNote?: string;
  }) => {
    setProcessingId(input.reviewId);
    setFeedback(null);
    setModalError(null);
    const inModal = activeModal === "view";
    try {
      const res = await toggleReviewVisibilityAction(input);
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [input.reviewId]: { ...prev[input.reviewId], ...updated },
        }));
        setFeedback({
          type: "success",
          message:
            updated.status === "hidden"
              ? "تم إخفاء التقييم وتحديث متوسط تقييم الصنايعي."
              : "تم إعادة نشر التقييم وتحديث متوسط تقييم الصنايعي.",
        });
        if (inModal) handleCloseModal();
        router.refresh();
      } else {
        const errMsg = (!res.success ? res.error : undefined) || "تعذر تحديث حالة التقييم";
        if (inModal) setModalError(errMsg);
        else setFeedback({ type: "error", message: errMsg });
      }
    } catch {
      const errMsg = "حدث خطأ غير متوقع أثناء تحديث التقييم";
      if (inModal) setModalError(errMsg);
      else setFeedback({ type: "error", message: errMsg });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSaveNote = async (reviewId: string, adminNote: string) => {
    setProcessingId(reviewId);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await updateReviewNoteAction({ reviewId, adminNote });
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [reviewId]: { ...prev[reviewId], ...updated },
        }));
        setFeedback({ type: "success", message: "تم حفظ ملاحظة الإدارة بنجاح." });
        router.refresh();
      } else {
        setModalError((!res.success ? res.error : undefined) || "تعذر حفظ الملاحظة");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حفظ الملاحظة");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setProcessingId(reviewId);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await deleteReviewAdminAction(reviewId);
      if (res.success) {
        setDeletedIds((prev) =>
          prev.includes(reviewId) ? prev : [...prev, reviewId]
        );
        setFeedback({
          type: "success",
          message: "تم حذف التقييم نهائياً وتحديث تقييم الصنايعي.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(res.error || "تعذر حذف التقييم");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حذف التقييم");
    } finally {
      setProcessingId(null);
    }
  };

  const modalKey = `${selectedReview?.id ?? "empty"}-${
    activeModal === "view" ? "open" : "closed"
  }`;

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="alert"
          aria-live="polite"
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 border ${
            feedback.type === "success" ? "bg-action/15 border-action text-foreground" : "bg-danger/15 border-danger text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? <Check className="size-5 text-action shrink-0" aria-hidden="true" /> : <AlertCircle className="size-5 text-danger shrink-0" aria-hidden="true" />}
            <span>{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs hover:opacity-75 cursor-pointer underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm">
            إغلاق
          </button>
        </div>
      )}

      <ReviewsToolbar
        activeStatus={activeStatus}
        onStatusChange={(status) =>
          setParams({ status: status === "all" ? null : status, page: null })
        }
        stats={initialData.stats}
        ratingFilter={activeRating}
        onRatingChange={(rating) =>
          setParams({ rating: rating === "all" ? null : rating, page: null })
        }
        searchQuery={searchQuery}
        onSearchChange={setDraftQuery}
      />

      <ReviewsTable
        reviews={reviews}
        onViewReview={(review) => {
          setModalError(null);
          openModal("view", review.id);
        }}
        onQuickToggle={(reviewId, nextStatus) =>
          handleToggleVisibility({ reviewId, nextStatus })
        }
        processingId={processingId}
      />

      <Pagination
        currentPage={initialData.currentPage}
        totalPages={totalPages}
        totalItems={initialData.totalFiltered}
        pageSize={initialData.pageSize}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      <ReviewDetailsModal
        key={modalKey}
        isOpen={activeModal === "view" && Boolean(selectedReview)}
        onClose={handleCloseModal}
        review={selectedReview}
        onToggleVisibility={handleToggleVisibility}
        onSaveNote={handleSaveNote}
        onDelete={handleDeleteReview}
        isProcessing={Boolean(processingId)}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
