"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { SubscriptionRequestItem } from "../types";
import {
  approveSubscriptionRequestAction,
  rejectSubscriptionRequestAction,
} from "../actions";

export interface SubscriptionFeedbackState {
  type: "success" | "error";
  message: string;
}

export interface UseSubscriptionActionsParams {
  setRequests: React.Dispatch<React.SetStateAction<SubscriptionRequestItem[]>>;
  setModalError: (error: string | null) => void;
  handleCloseModal: () => void;
}

export function useSubscriptionActions({
  setRequests,
  setModalError,
  handleCloseModal,
}: UseSubscriptionActionsParams) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] =
    React.useState<SubscriptionFeedbackState | null>(null);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleApprove = async (
    req: SubscriptionRequestItem,
    days: number | null,
    adminNote?: string
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await approveSubscriptionRequestAction(
        req.id,
        days,
        adminNote
      );
      if (res.success) {
        const newEndsAt = res.data?.subscription_ends_at || null;
        setRequests((prev) =>
          prev.map((item) =>
            item.id === req.id
              ? {
                  ...item,
                  status: "approved",
                  admin_note: adminNote || null,
                  reviewed_at: new Date().toISOString(),
                  subscription_ends_at: newEndsAt,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم اعتماد إيصال (${req.technician_name}) وتمديد اشتراكه بنجاح.`,
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(res.error || "فشل اعتماد الطلب");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء معالجة الطلب");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (
    req: SubscriptionRequestItem,
    adminNote: string
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await rejectSubscriptionRequestAction(req.id, adminNote);
      if (res.success) {
        setRequests((prev) =>
          prev.map((item) =>
            item.id === req.id
              ? {
                  ...item,
                  status: "rejected",
                  admin_note: adminNote,
                  reviewed_at: new Date().toISOString(),
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم رفض إيصال (${req.technician_name}) وتسجيل سبب الرفض.`,
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(res.error || "فشل رفض الطلب");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء رفض الطلب");
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    isProcessing,
    feedback,
    setFeedback,
    handleApprove,
    handleReject,
  };
}
