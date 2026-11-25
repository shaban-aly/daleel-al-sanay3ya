"use client";

import * as React from "react";
import {
  Search,
  Receipt,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Check,
} from "lucide-react";
import { Input, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
import { SubscriptionsTable } from "./SubscriptionsTable";
import { ReceiptModal } from "./ReceiptModal";
import type { SubscriptionRequestItem, SubscriptionTabType } from "../types";
import {
  approveSubscriptionRequestAction,
  rejectSubscriptionRequestAction,
} from "../actions";

const TAB_CONFIG: {
  id: SubscriptionTabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "الكل", icon: Receipt },
  { id: "pending", label: "قيد المراجعة", icon: Clock },
  { id: "approved", label: "المقبولة", icon: CheckCircle2 },
  { id: "rejected", label: "المرفوضة", icon: XCircle },
];

export interface SubscriptionsManagerProps {
  initialRequests: SubscriptionRequestItem[];
}

export const SubscriptionsManager: React.FC<SubscriptionsManagerProps> = ({
  initialRequests,
}) => {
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

  // اعتماد الإيصال
  const handleApprove = async (
    req: SubscriptionRequestItem,
    days: number,
    adminNote?: string
  ) => {
    setIsProcessing(true);
    setFeedback(null);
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
        closeModal();
      } else {
        setFeedback({ type: "error", message: res.error || "فشل اعتماد الطلب" });
      }
    } catch {
      setFeedback({ type: "error", message: "حدث خطأ غير متوقع أثناء معالجة الطلب" });
    } finally {
      setIsProcessing(false);
    }
  };

  // رفض الإيصال
  const handleReject = async (req: SubscriptionRequestItem, adminNote: string) => {
    setIsProcessing(true);
    setFeedback(null);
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
        closeModal();
      } else {
        setFeedback({ type: "error", message: res.error || "فشل رفض الطلب" });
      }
    } catch {
      setFeedback({ type: "error", message: "حدث خطأ غير متوقع أثناء رفض الطلب" });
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(val) => setParam("tab", val === "all" ? null : val)}
        >
          <TabsList className="overflow-x-auto max-w-full justify-start">
            {TAB_CONFIG.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="flex items-center gap-2 text-xs font-bold"
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                  <span
                    dir="ltr"
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      isActive
                        ? "bg-on-accent/20 text-on-accent"
                        : "bg-elevated text-foreground"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        {/* شريط البحث */}
        <div className="w-full md:w-72">
          <Input
            icon={<Search className="size-4" />}
            aria-label="البحث في طلبات الاشتراكات"
            placeholder="بحث بالاسم أو الهاتف أو المهنة…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs min-h-11"
          />
        </div>
      </div>

      {/* جدول وبطاقات الطلبات */}
      <SubscriptionsTable
        requests={filteredRequests}
        onViewReceipt={(req) => openModal("receipt", req.id)}
      />

      {/* مودال معاينة الإيصال */}
      <ReceiptModal
        isOpen={activeModal === "receipt" && Boolean(selectedRequest)}
        onClose={closeModal}
        request={selectedRequest}
        onApprove={handleApprove}
        onReject={handleReject}
        isProcessing={isProcessing}
      />
    </div>
  );
};
