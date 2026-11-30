"use client";

import * as React from "react";
import type { Category, Area } from "@/features/taxonomy";
import type { TechnicianListItem } from "../types";
import { computeSubscriptionState } from "../utils";
import { useTechnicianVerificationActions } from "./useTechnicianVerificationActions";
import { useTechnicianManagementActions } from "./useTechnicianManagementActions";

export { computeSubscriptionState };

export interface FeedbackState {
  type: "success" | "error";
  message: string;
}

export function useTechnicianActions(
  initialTechnicians: TechnicianListItem[],
  categories: Category[] = [],
  areas: Area[] = []
) {
  const [technicians, setTechnicians] =
    React.useState<TechnicianListItem[]>(initialTechnicians);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] = React.useState<FeedbackState | null>(null);

  const [prevInitial, setPrevInitial] = React.useState(initialTechnicians);
  if (initialTechnicians !== prevInitial) {
    setPrevInitial(initialTechnicians);
    setTechnicians(initialTechnicians);
  }

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const reportError = (
    message: string,
    onErrorCallback?: (error: string) => void
  ): { ok: false; error: string } => {
    if (onErrorCallback) {
      onErrorCallback(message);
    } else {
      setFeedback({ type: "error", message });
    }
    return { ok: false, error: message };
  };

  const verificationActions = useTechnicianVerificationActions({
    setTechnicians,
    setIsProcessing,
    setFeedback,
    reportError,
  });

  const managementActions = useTechnicianManagementActions({
    categories,
    areas,
    setTechnicians,
    setIsProcessing,
    setFeedback,
    reportError,
  });

  return {
    technicians,
    isProcessing,
    feedback,
    setFeedback,
    ...verificationActions,
    ...managementActions,
  };
}
