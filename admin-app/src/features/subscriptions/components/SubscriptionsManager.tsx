"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { useModalError, useUrlState } from "@/lib/hooks";
import { SubscriptionsTable } from "./SubscriptionsTable";
import { SubscriptionsToolbar } from "./SubscriptionsToolbar";
import { ReceiptModal } from "./ReceiptModal";
import type { SubscriptionRequestItem, SubscriptionTabType } from "../types";
import {
  approveSubscriptionRequestAction,
  rejectSubscriptionRequestAction,
} from "../actions";

export interface SubscriptionsManagerProps {
  initialRequests: SubscriptionRequestItem[];
}

export const SubscriptionsManager: React.FC<SubscriptionsManagerProps> = ({
  initialRequests,
}) => {
  const router = useRouter();
  const {
    getParam,
    setParam,
    openModal,
    closeModal,
    activeModal,
    activeId,
  } = useUrlState();

  const [requests, setRequests] =
    React.useState<SubscriptionRequestItem[]>(initialRequests);
  const { modalError, setModalError } = useModalError(activeModal, activeId);

  const rawTab = getParam("tab");
  const activeTab: SubscriptionTabType = (
    ["all", "pending", "approved", "rejected"].includes(rawTab)
      ? rawTab
      : "all"
  ) as SubscriptionTabType;

  const urlQ = getParam("q");
  const [searchQuery, setSearchQuery] = React.useState(urlQ);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // استنتاج الطلب المحدد لمعاينة الإيصال من الرابط (URL State)
  const selectedRequest = React.useMemo<SubscriptionRequestItem | null>(() => {
    if (activeModal === "receipt" && activeId) {
      return requests.find((r) => r.id === activeId) || null;
    }
    return null;
  }, [activeModal, activeId, requests]);

  const [prevInitialRequests, setPrevInitialRequests] = React.useState(initialRequests);
  if (initialRequests !== prevInitialRequests) {
    setPrevInitialRequests(initialRequests);
    setRequests(initialRequests);
  }

  // مزامنة حالة البحث مع الرابط (URL State)
  const [prevUrlQ, setPrevUrlQ] = React.useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchQuery(urlQ);
  }

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlQ) {
        setParam("q", searchQuery.trim() || null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParam]);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // إحصائيات التبويبات
  const counts = React.useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((r) => r.status === "pending").length,
      approved: requests.filter((r) => r.status === "approved").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    }),
    [requests]
  );

  // تصفية الطلبات حسب التبويب والبحث
  const filteredRequests = React.useMemo(() => {
    return requests.filter((req) => {
      if (activeTab !== "all" && req.status !== activeTab) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        req.technician_name.toLowerCase().includes(q) ||
        req.technician_phone.includes(q) ||
        req.category_name.toLowerCase().includes(q) ||
        req.area_name.toLowerCase().includes(q) ||
        (req.note && req.note.toLowerCase().includes(q))
      );
    });
  }, [requests, activeTab, searchQuery]);

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  // اعتماد الإيصال (days = null يستخدم مدة الباقة المطلوبة تلقائياً)
  const handleApprove = async (
    req: SubscriptionRequestItem,
    days: number | null,
    adminNote?: string
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await approveSubscriptionRequestAction(req.id, days, adminNote);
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

  // رفض الإيصال
  const handleReject = async (req: SubscriptionRequestItem, adminNote: string) => {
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

  return (
    <div className="space-y-5">
      {/* رسالة التنبيه إن وجدت */}
      {feedback && (
        <div
          role="alert"
          aria-live="polite"
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 border ${
            feedback.type === "success"
              ? "bg-action/15 border-action text-foreground"
              : "bg-danger/15 border-danger text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <Check className="size-5 text-action shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-5 text-danger shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs hover:opacity-75 cursor-pointer underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* التبويبات وأدوات البحث */}
      <SubscriptionsToolbar
        activeTab={activeTab}
        onTabChange={(tab) => setParam("tab", tab === "all" ? null : tab)}
        counts={counts}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* جدول وبطاقات الطلبات */}
      <SubscriptionsTable
        requests={filteredRequests}
        onViewReceipt={(req) => {
          setModalError(null);
          openModal("receipt", req.id);
        }}
      />

      {/* مودال معاينة الإيصال */}
      <ReceiptModal
        isOpen={activeModal === "receipt" && Boolean(selectedRequest)}
        onClose={handleCloseModal}
        request={selectedRequest}
        onApprove={handleApprove}
        onReject={handleReject}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
