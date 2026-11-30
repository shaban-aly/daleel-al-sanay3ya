"use client";

import * as React from "react";
import type { Category, Area } from "@/features/taxonomy";
import { sanitizePhoneNumber, sanitizeWhatsappNumber } from "@/lib/utils";
import type { TechnicianListItem } from "../types";
import type { EditTechnicianPayload } from "./EditTechnicianModal";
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
  updateTechnicianByAdminAction,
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
        return { ok: true };
      }
      return reportError(res.error || "فشل اعتماد الصنايعي", onErrorCallback);
    } catch {
      return reportError("حدث خطأ غير متوقع أثناء اعتماد الصنايعي", onErrorCallback);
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
      return reportError("حدث خطأ غير متوقع أثناء رفض طلب الاعتماد", onErrorCallback);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExtendSubscription = async (
    tech: TechnicianListItem,
    days: number,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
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
        return { ok: true };
      }
      return reportError(
        (!res.success ? res.error : null) || "فشل تمديد الاشتراك",
        onErrorCallback
      );
    } catch {
      return reportError("حدث خطأ غير متوقع أثناء تمديد الاشتراك", onErrorCallback);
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

  const handleDeleteUnclaimed = async (
    tech: TechnicianListItem,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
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
        return { ok: true };
      }
      return reportError(res.error || "فشل حذف حساب الصنايعي", onErrorCallback);
    } catch {
      return reportError(
        "حدث خطأ غير متوقع أثناء حذف حساب الصنايعي",
        onErrorCallback
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateTechnician = async (
    tech: TechnicianListItem,
    payload: EditTechnicianPayload,
    onSuccessCallback?: () => void
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await updateTechnicianByAdminAction({
        id: tech.id,
        fullName: payload.fullName,
        categoryId: payload.categoryId,
        areaId: payload.areaId,
        phone: payload.phone,
        whatsapp: payload.whatsapp,
        bio: payload.bio,
        avatarUrl: payload.avatarUrl,
      });

      if (res.success && res.data) {
        const nextCategory = categories.find((c) => c.id === payload.categoryId);
        const nextArea = areas.find((a) => a.id === payload.areaId);
        const cleanPhone = sanitizePhoneNumber(payload.phone);
        const cleanWhatsapp = sanitizeWhatsappNumber(payload.whatsapp);
        const { updatedAt, avatarUrl, fullAvatarUrl } = res.data;

        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  full_name: payload.fullName,
                  category_id: payload.categoryId,
                  category_name: nextCategory?.name ?? item.category_name,
                  category_slug: nextCategory?.slug ?? item.category_slug,
                  category_sort_order:
                    nextCategory?.sort_order ?? item.category_sort_order,
                  area_id: payload.areaId,
                  area_name: nextArea?.name ?? item.area_name,
                  area_slug: nextArea?.slug ?? item.area_slug,
                  phone: cleanPhone,
                  whatsapp: cleanWhatsapp,
                  bio: payload.bio,
                  avatar_url: avatarUrl,
                  full_avatar_url: fullAvatarUrl,
                  updated_at: updatedAt,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم تحديث بيانات الصنايعي (${payload.fullName}) بنجاح.`,
        });
        onSuccessCallback?.();
        return { ok: true };
      }

      const errorMsg =
        (!res.success ? res.error : null) || "فشل تحديث بيانات الصنايعي";
      setFeedback({ type: "error", message: errorMsg });
      return { ok: false, error: errorMsg };
    } catch {
      const errorMsg = "حدث خطأ غير متوقع أثناء تعديل بيانات الصنايعي";
      setFeedback({ type: "error", message: errorMsg });
      return { ok: false, error: errorMsg };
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
    handleUpdateTechnician,
  };
}
