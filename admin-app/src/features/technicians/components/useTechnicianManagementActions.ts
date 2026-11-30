"use client";

import * as React from "react";
import type { Category, Area } from "@/features/taxonomy";
import { sanitizePhoneNumber, sanitizeWhatsappNumber } from "@/lib/utils";
import type { TechnicianListItem } from "../types";
import { computeSubscriptionState } from "../utils";
import type { EditTechnicianPayload } from "./EditTechnicianModal";
import { toggleTechnicianActiveAction } from "../actions";
import {
  cancelTechnicianSubscriptionAction,
  deleteTechnicianAction,
  manualExtendSubscriptionAction,
  updateTechnicianByAdminAction,
} from "../management-actions";
import type { FeedbackState } from "./useTechnicianActions";

interface UseTechnicianManagementActionsParams {
  categories: Category[];
  areas: Area[];
  setTechnicians: React.Dispatch<React.SetStateAction<TechnicianListItem[]>>;
  setIsProcessing: React.Dispatch<React.SetStateAction<boolean>>;
  setFeedback: React.Dispatch<React.SetStateAction<FeedbackState | null>>;
  reportError: (
    message: string,
    onErrorCallback?: (error: string) => void
  ) => { ok: false; error: string };
}

export function useTechnicianManagementActions({
  categories,
  areas,
  setTechnicians,
  setIsProcessing,
  setFeedback,
  reportError,
}: UseTechnicianManagementActionsParams) {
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
      return reportError(
        "حدث خطأ غير متوقع أثناء تمديد الاشتراك",
        onErrorCallback
      );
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

  const handleDeleteTechnician = async (
    tech: TechnicianListItem,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await deleteTechnicianAction(tech.id);
      if (res.success) {
        setTechnicians((prev) => prev.filter((item) => item.id !== tech.id));
        setFeedback({
          type: "success",
          message: `تم حذف حساب الصنايعي (${tech.full_name}) نهائياً.`,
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

  const handleCancelSubscription = async (
    tech: TechnicianListItem,
    adminNote?: string,
    onSuccessCallback?: () => void,
    onErrorCallback?: (error: string) => void
  ): Promise<{ ok: boolean; error?: string }> => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await cancelTechnicianSubscriptionAction(tech.id, adminNote);
      if (res.success && res.data) {
        const endedAt = res.data.subscription_ends_at;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  subscription_ends_at: endedAt,
                  days_remaining: 0,
                  is_subscription_active: false,
                  has_pending_receipt: false,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم إلغاء اشتراك الصنايعي (${tech.full_name}) بنجاح.`,
        });
        onSuccessCallback?.();
        return { ok: true };
      }
      return reportError(
        (!res.success ? res.error : null) || "فشل إلغاء اشتراك الصنايعي",
        onErrorCallback
      );
    } catch {
      return reportError(
        "حدث خطأ غير متوقع أثناء إلغاء اشتراك الصنايعي",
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
    handleExtendSubscription,
    handleCancelSubscription,
    handleToggleActive,
    handleDeleteTechnician,
    handleUpdateTechnician,
  };
}
