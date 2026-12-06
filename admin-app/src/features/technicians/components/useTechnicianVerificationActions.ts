"use client";

import * as React from "react";
import type { TechnicianListItem } from "../types";
import { computeSubscriptionState } from "../utils";
import {
  approveTechnicianAction,
  markExpiryRemindedAction,
  rejectTechnicianAction,
  toggleTechnicianContactOverrideAction,
  toggleTechnicianVerifiedAction,
} from "../actions";
import type { FeedbackState } from "./useTechnicianActions";

interface UseTechnicianVerificationActionsParams {
  setTechnicians: React.Dispatch<React.SetStateAction<TechnicianListItem[]>>;
  setIsProcessing: React.Dispatch<React.SetStateAction<boolean>>;
  setFeedback: React.Dispatch<React.SetStateAction<FeedbackState | null>>;
  reportError: (
    message: string,
    onErrorCallback?: (error: string) => void
  ) => { ok: false; error: string };
}

export function useTechnicianVerificationActions({
  setTechnicians,
  setIsProcessing,
  setFeedback,
  reportError,
}: UseTechnicianVerificationActionsParams) {
  const handleApprove = async (
    tech: TechnicianListItem,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await approveTechnicianAction(tech.id);
      if (res.success) {
        const newEndsAt = res.data?.subscription_ends_at || null;
        const { daysRemaining, isActive } = computeSubscriptionState(newEndsAt);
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
          message: `تم اعتماد بطاقة الصنايعي (${tech.full_name}) بنجاح.`,
        });
        onSuccessCallback?.();
        return { ok: true };
      }
      return reportError(res.error || "فشل اعتماد الصنايعي", onErrorCallback);
    } catch {
      return reportError(
        "حدث خطأ غير متوقع أثناء اعتماد الصنايعي",
        onErrorCallback
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (
    tech: TechnicianListItem,
    reason: string,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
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
        return { ok: true };
      }
      return reportError(res.error || "فشل رفض طلب الاعتماد", onErrorCallback);
    } catch {
      return reportError(
        "حدث خطأ غير متوقع أثناء رفض طلب الاعتماد",
        onErrorCallback
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleVerified = async (
    tech: TechnicianListItem,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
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
        return { ok: true };
      }
      return reportError(
        (!res.success ? res.error : null) || "فشل تحديث شارة التوثيق",
        onErrorCallback
      );
    } catch {
      return reportError(
        "حدث خطأ غير متوقع أثناء تحديث شارة التوثيق",
        onErrorCallback
      );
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

  const handleToggleContactOverride = async (
    tech: TechnicianListItem
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsProcessing(true);
    setFeedback(null);
    const nextBypass = !tech.bypass_contact_override;
    try {
      const res = await toggleTechnicianContactOverrideAction(
        tech.id,
        nextBypass
      );
      if (res.success && res.data) {
        const confirmed = res.data.bypass_contact_override;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? { ...item, bypass_contact_override: confirmed }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: confirmed
            ? `تم استثناء الصنايعي (${tech.full_name}): يستقبل المكالمات على رقمه مباشرة.`
            : `تم تحويل مكالمات الصنايعي (${tech.full_name}) لتتبع أرقام الإدارة.`,
        });
        return { ok: true };
      }
      return reportError(
        (!res.success ? res.error : null) || "فشل تحديث إعداد تحويل التواصل"
      );
    } catch {
      return reportError("حدث خطأ غير متوقع أثناء تحديث إعداد تحويل التواصل");
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    handleApprove,
    handleReject,
    handleToggleVerified,
    handleToggleContactOverride,
    handleMarkExpiryReminded,
  };
}
