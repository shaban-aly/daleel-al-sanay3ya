"use client";

import * as React from "react";
import type { TechnicianListItem } from "../queries";
import {
  approveTechnicianAction,
  rejectTechnicianAction,
  toggleTechnicianActiveAction,
} from "../actions";
import { manualExtendSubscriptionAction } from "../management-actions";

export interface FeedbackState {
  type: "success" | "error";
  message: string;
}

function computeSubscriptionState(endsAt: string | null): {
  daysRemaining: number | null;
  isActive: boolean;
} {
  if (!endsAt) {
    return { daysRemaining: null, isActive: false };
  }
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) {
    return { daysRemaining: null, isActive: false };
  }
  const diffMs = end - Date.now();
  return {
    daysRemaining: Math.ceil(diffMs / (1000 * 60 * 60 * 24)),
    isActive: diffMs > 0,
  };
}

export function useTechnicianActions(
  initialTechnicians: TechnicianListItem[]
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

  const handleApprove = async (
    tech: TechnicianListItem,
    onSuccessCallback?: () => void
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await approveTechnicianAction(tech.id);
      if (res.success) {
        const newEndsAt = res.data?.subscription_ends_at || null;
        const { daysRemaining, isActive } = computeSubscriptionState(newEndsAt);
        const grantedTrial = !tech.subscription_ends_at && Boolean(newEndsAt);
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  verification_status: "approved",
                  rejection_reason: null,
                  subscription_ends_at: newEndsAt,
                  days_remaining: daysRemaining,
                  is_subscription_active: isActive,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: grantedTrial
            ? `تم اعتماد وتوثيق الصنايعي (${tech.full_name}) بنجاح ومنحه 30 يوماً فترة تجريبية مجانية.`
            : `تم اعتماد وتوثيق الصنايعي (${tech.full_name}) بنجاح.`,
        });
        onSuccessCallback?.();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل اعتماد الصنايعي",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء اعتماد الصنايعي",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (
    tech: TechnicianListItem,
    reason: string,
    onSuccessCallback?: () => void
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    const trimmedReason = reason.trim();
    try {
      const res = await rejectTechnicianAction(tech.id, trimmedReason);
      if (res.success) {
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  verification_status: "rejected",
                  rejection_reason: trimmedReason,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم رفض توثيق الصنايعي (${tech.full_name}) وتوضيح السبب.`,
        });
        onSuccessCallback?.();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل رفض طلب التوثيق",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء رفض طلب التوثيق",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExtendSubscription = async (
    tech: TechnicianListItem,
    days: number,
    onSuccessCallback?: () => void
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await manualExtendSubscriptionAction(tech.id, days);
      if (res.success && res.data) {
        const newEndsAt = res.data.subscription_ends_at;
        const { daysRemaining, isActive } = computeSubscriptionState(newEndsAt);
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  subscription_ends_at: newEndsAt,
                  days_remaining: daysRemaining,
                  is_subscription_active: isActive,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم تمديد اشتراك الصنايعي (${tech.full_name}) لمدة ${days} يوماً بنجاح.`,
        });
        onSuccessCallback?.();
      } else {
        setFeedback({
          type: "error",
          message: (!res.success ? res.error : null) || "فشل تمديد الاشتراك",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء تمديد الاشتراك",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleActive = async (tech: TechnicianListItem) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await toggleTechnicianActiveAction(tech.id, tech.is_active);
      if (res.success && res.data) {
        const nextState = res.data.is_active;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id ? { ...item, is_active: nextState } : item
          )
        );
        setFeedback({
          type: "success",
          message: nextState
            ? `تم تنشيط حساب الصنايعي (${tech.full_name}) بنجاح.`
            : `تم تعطيل حساب الصنايعي (${tech.full_name}). لن يظهر في الدليل العام.`,
        });
      } else {
        setFeedback({
          type: "error",
          message:
            (!res.success ? res.error : null) || "فشل تغيير حالة تفعيل الحساب",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء تغيير حالة التفعيل",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    technicians,
    isProcessing,
    feedback,
    setFeedback,
    handleApprove,
    handleReject,
    handleExtendSubscription,
    handleToggleActive,
  };
}
