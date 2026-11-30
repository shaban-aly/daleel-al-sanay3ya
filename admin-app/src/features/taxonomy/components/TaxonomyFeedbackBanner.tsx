"use client";

import * as React from "react";
import { Check, AlertCircle } from "lucide-react";
import type { TaxonomyFeedback } from "../types";

export interface TaxonomyFeedbackBannerProps {
  feedback: TaxonomyFeedback | null;
}

export const TaxonomyFeedbackBanner: React.FC<TaxonomyFeedbackBannerProps> = ({
  feedback,
}) => {
  if (!feedback) return null;

  return (
    <div
      role={feedback.type === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
        feedback.type === "success"
          ? "bg-action/10 border-action text-foreground"
          : "bg-danger/10 border-danger text-foreground"
      }`}
    >
      {feedback.type === "success" ? (
        <Check className="size-5 text-action shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="size-5 text-danger shrink-0" aria-hidden="true" />
      )}
      <span className="text-sm font-semibold">{feedback.message}</span>
    </div>
  );
};
