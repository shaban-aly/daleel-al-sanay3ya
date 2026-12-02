"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { banClientUserAction, unbanClientUserAction } from "../actions";
import { softPurgeClientUserAction } from "../purge-actions";
import type { AdminClientUser, FetchAdminClientUsersResult } from "../types";

interface UseClientUserActionsParams {
  initialData: FetchAdminClientUsersResult;
  setModalError: (error: string | null) => void;
  closeModal: () => void;
}

export function useClientUserActions({
  initialData,
  setModalError,
  closeModal,
}: UseClientUserActionsParams) {
  const router = useRouter();
  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<AdminClientUser>>
  >({});
  const [prevInitialData, setPrevInitialData] = React.useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setOverrides({});
  }

  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const handleBan = async (userId: string, reason: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await banClientUserAction({ userId, reason });
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم حظر العميل وإخفاء تقييماته من الدليل العام.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(
          (!res.success ? res.error : undefined) || "تعذر حظر العميل"
        );
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حظر العميل");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnban = async (userId: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await unbanClientUserAction(userId);
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم فك حظر العميل بنجاح.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(
          (!res.success ? res.error : undefined) || "تعذر فك حظر العميل"
        );
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء فك الحظر");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSoftPurge = async (userId: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await softPurgeClientUserAction(userId);
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم حذف وتطهير حساب العميل وحذف تقييماته نهائياً.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(
          (!res.success ? res.error : undefined) || "تعذر حذف وتطهير الحساب"
        );
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء تطهير الحساب");
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    overrides,
    isProcessing,
    feedback,
    setFeedback,
    handleCloseModal,
    handleBan,
    handleUnban,
    handleSoftPurge,
  };
}
