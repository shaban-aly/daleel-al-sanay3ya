"use client";

import * as React from "react";
import type { TechnicianListItem } from "../types";
import {
  approveTechnicianAction,
  markExpiryRemindedAction,
  rejectTechnicianAction,
  toggleTechnicianActiveAction,
  toggleTechnicianVerifiedAction,
} from "../actions";
import {
  deleteUnclaimedTechnicianAction,
  manualExtendSubscriptionAction,
} from "../management-actions";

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
            ? `تم اعتماد الصنايعي (${tech.full_name}) بنجاح ومنحه 30 يوماً فترة تجريبية مجانية.`
            : `تم اعتماد الصنايعي (${tech.full_name}) بنجاح.`,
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
          message: `تم رفض اعتماد الصنايعي (${tech.full_name}) وتوضيح السبب.`,
        });
        onSuccessCallback?.();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل رفض طلب الاعتماد",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء رفض طلب الاعتماد",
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

  const handleToggleVerified = async (tech: TechnicianListItem) => {
    setIsProcessing(true);
    setFeedback(null);
    const nextVerified = !tech.is_verified;
    try {
      const res = await toggleTechnicianVerifiedAction(tech.id, nextVerified);
      if (res.success && res.data) {
        const confirmed = res.data.is_verified;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id ? { ...item, is_verified: confirmed } : item
          )
        );
        setFeedback({
          type: "success",
          message: confirmed
            ? `تم منح شارة «موثق» للصنايعي (${tech.full_name}) بنجاح.`
            : `تمت إزالة شارة «موثق» عن الصنايعي (${tech.full_name}).`,
        });
      } else {
        setFeedback({
          type: "error",
          message: (!res.success ? res.error : null) || "فشل تحديث شارة التوثيق",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء تحديث شارة التوثيق",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMarkExpiryReminded = async (tech: TechnicianListItem) => {
    try {
      const res = await markExpiryRemindedAction(tech.id);
      if (res.success && res.data) {
        const stampedAt = res.data.last_expiry_reminder_at;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? { ...item, last_expiry_reminder_at: stampedAt }
              : item
          )
        );
      } else if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error || "تعذر تسجيل حالة التذكير",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء تسجيل تذكير انتهاء الاشتراك",
      });
    }
  };

  const handleDeleteUnclaimed = async (
    tech: TechnicianListItem,
    onSuccessCallback?: () => void
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await deleteUnclaimedTechnicianAction(tech.id);
      if (res.success) {
        setTechnicians((prev) => prev.filter((item) => item.id !== tech.id));
        setFeedback({
          type: "success",
          message: `تم حذف السجل الإداري للصنايعي (${tech.full_name}) نهائياً.`,
        });
        onSuccessCallback?.();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل حذف حساب الصنايعي",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء حذف حساب الصنايعي",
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
    handleToggleVerified,
    handleMarkExpiryReminded,
    handleDeleteUnclaimed,
  };
}
