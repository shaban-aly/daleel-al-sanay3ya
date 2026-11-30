"use client";

import * as React from "react";
import { Check, AlertCircle } from "lucide-react";
import type { FeedbackState } from "./useTechnicianActions";

export interface TechnicianFeedbackBannerProps {
  feedback: FeedbackState | null;
  onClose: () => void;
}

export const TechnicianFeedbackBanner: React.FC<TechnicianFeedbackBannerProps> = ({
  feedback,
  onClose,
}) => {
  if (!feedback) return null;

  return (
    <div
      role={feedback.type === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs md:text-sm font-medium transition-all ${
        feedback.type === "success"
          ? "bg-action/10 border-action/30 text-foreground"
          : "bg-danger/10 border-danger/30 text-foreground"
      }`}
    >
      <div className="flex items-center gap-2">
        {feedback.type === "success" ? (
          <Check className="size-4 text-action shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
        )}
        <span>{feedback.message}</span>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
      >
        إغلاق
      </button>
    </div>
  );
};
