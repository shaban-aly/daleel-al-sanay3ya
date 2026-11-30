"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { upsertReviewAction } from "../actions";
import { useMyTechnicianReview } from "../hooks/useMyTechnicianReview";
import type { OwnReview } from "../types";
import { PublishedReviewBox } from "./PublishedReviewBox";
import { ReviewStatusGate } from "./ReviewStatusGate";

export interface ReviewFormProps {
  technicianId: string;
}

const MAX_COMMENT_LENGTH = 500;

interface ReviewEditorProps {
  technicianId: string;
  ownReview: OwnReview | null;
  statusMessage?: string | null;
  onCancel?: () => void;
  onSaved: (message: string) => Promise<void>;
}

function ReviewEditor({
  technicianId,
  ownReview,
  statusMessage,
  onCancel,
  onSaved,
}: ReviewEditorProps) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(ownReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(ownReview?.comment || "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const starRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const currentPath = `/technicians/${technicianId}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await upsertReviewAction({
        technicianId,
        rating,
        comment,
      });

      if (res.error) {
        setError(res.error);
        if (res.code === "INCOMPLETE_PROFILE") {
          router.push(`/complete-profile?next=${encodeURIComponent(currentPath)}`);
        }
        return;
      }

      await onSaved(res.success || "تم حفظ التقييم بنجاح.");
    });
  };

  const activeStars = hoverRating || rating;

  const handleStarKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    star: number
  ) => {
    let nextStar: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextStar = star < 5 ? star + 1 : 1;
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextStar = star > 1 ? star - 1 : 5;
    } else if (e.key === "Home") {
      nextStar = 1;
    } else if (e.key === "End") {
      nextStar = 5;
    }
    if (nextStar !== null) {
      e.preventDefault();
      setRating(nextStar);
      starRefs.current[nextStar - 1]?.focus();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-elevated p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-bold text-foreground">
          {ownReview ? "تعديل تقييمك" : "أضف تقييمك للصنايعي"}
        </h3>

        <div
          role="radiogroup"
          aria-label="اختر التقييم بالنجوم"
          className="flex items-center gap-1"
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= activeStars;
            return (
              <button
                key={star}
                ref={(el) => {
                  starRefs.current[star - 1] = el;
                }}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} من 5 نجوم`}
                tabIndex={rating === star ? 0 : -1}
                onMouseEnter={() => setHoverRating(star)}
                onClick={() => setRating(star)}
                onKeyDown={(e) => handleStarKeyDown(e, star)}
                className="flex size-11 items-center justify-center rounded-lg hover:bg-card transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Star
                  className={`size-6 transition-transform ${
                    active
                      ? "text-warning fill-warning scale-105"
                      : "text-border-strong"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      <Textarea
        name="comment"
        label="تعليقك (اختياري)"
        placeholder="احكِ لنا باختصار عن تجربتك، جودة الشغل، والالتزام بالمواعيد..."
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
        maxLength={MAX_COMMENT_LENGTH}
        rows={3}
        disabled={isPending}
      />

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>الحد الأقصى 500 حرف</span>
        <span dir="ltr" className="tabular-nums font-mono">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </span>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          loadingText="جاري الحفظ..."
          className="flex-1 sm:flex-none"
        >
          {ownReview ? "تحديث التقييم" : "نشر التقييم"}
        </Button>

        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={onCancel}
            className="min-h-12 px-4"
          >
            إلغاء
          </Button>
        )}
      </div>
    </form>
  );
}

export function ReviewForm({ technicianId }: ReviewFormProps) {
  const router = useRouter();
  const status = useMyTechnicianReview(technicianId);
  const { ownReview, refresh } = status;
  const [isEditing, setIsEditing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const isEligible =
    !status.isLoading &&
    !status.error &&
    status.isAuthenticated &&
    status.profileCompleted &&
    !status.isBanned &&
    !status.isDeleted &&
    !status.isSelfTechnician &&
    ownReview?.status !== "hidden";

  if (!isEligible) {
    return (
      <ReviewStatusGate
        technicianId={technicianId}
        isLoading={status.isLoading}
        error={status.error}
        onRetry={status.retry}
        isAuthenticated={status.isAuthenticated}
        profileCompleted={status.profileCompleted}
        isBanned={status.isBanned}
        isDeleted={status.isDeleted}
        isSelfTechnician={status.isSelfTechnician}
        ownReview={ownReview}
      />
    );
  }

  const handleSaved = async (message: string) => {
    setIsEditing(false);
    setFeedbackMessage(message);
    await refresh();
    router.refresh();
  };

  const handleDeleted = async (message: string) => {
    setIsEditing(false);
    setFeedbackMessage(message);
    await refresh();
    router.refresh();
  };

  if (ownReview && !isEditing) {
    return (
      <PublishedReviewBox
        review={ownReview}
        technicianId={technicianId}
        statusMessage={feedbackMessage}
        onEdit={() => {
          setFeedbackMessage(null);
          setIsEditing(true);
        }}
        onDeleted={handleDeleted}
      />
    );
  }

  return (
    <ReviewEditor
      key={`${ownReview?.id ?? "new"}-${ownReview?.updated_at ?? ""}`}
      technicianId={technicianId}
      ownReview={ownReview}
      statusMessage={!ownReview ? feedbackMessage : null}
      onCancel={ownReview ? () => setIsEditing(false) : undefined}
      onSaved={handleSaved}
    />
  );
}
