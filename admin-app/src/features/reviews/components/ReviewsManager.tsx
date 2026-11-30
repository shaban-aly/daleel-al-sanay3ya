"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { ReviewsToolbar } from "./ReviewsToolbar";
import { ReviewsTable } from "./ReviewsTable";
import { ReviewDetailsModal } from "./ReviewDetailsModal";
import { useReviewFilters } from "./useReviewFilters";
import {
  toggleReviewVisibilityAction,
  updateReviewNoteAction,
  deleteReviewAdminAction,
} from "../actions";
import type {
  FetchAdminReviewsResult,
  ReviewStatus,
} from "../types";

export interface ReviewsManagerProps {
  initialData: FetchAdminReviewsResult;
  initialStatus?: string;
  initialRating?: string;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string;
  initialModalId?: string;
}

export const ReviewsManager: React.FC<ReviewsManagerProps> = ({
  initialData,
  initialStatus,
  initialRating,
  initialQuery,
  initialModal,
  initialModalId,
}) => {
  const router = useRouter();
  const {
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
  } = useReviewFilters(initialData, {
    initialStatus,
    initialRating,
    initialQuery,
    initialModal,
    initialModalId,
  });

  const [processingId, setProcessingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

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
        applyOverride(input.reviewId, updated);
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
        applyOverride(reviewId, res.data);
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
        markDeleted(reviewId);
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
          role={feedback.type === "error" ? "alert" : "status"}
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
