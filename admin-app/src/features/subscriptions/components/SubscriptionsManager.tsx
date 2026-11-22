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
import { Input } from "@/components/ui";
import { SubscriptionsTable } from "./SubscriptionsTable";
import { ReceiptModal } from "./ReceiptModal";
import type {
  SubscriptionRequestItem,
  SubscriptionTabType,
} from "../types";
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
  const [requests, setRequests] =
    React.useState<SubscriptionRequestItem[]>(initialRequests);
  const [activeTab, setActiveTab] = React.useState<SubscriptionTabType>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const [selectedRequest, setSelectedRequest] =
    React.useState<SubscriptionRequestItem | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    setRequests(initialRequests);
  }, [initialRequests]);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // إحصائيات التبويبات
  const counts = React.useMemo(() => {
    const pending = requests.filter((r) => r.status === "pending").length;
    const approved = requests.filter((r) => r.status === "approved").length;
    const rejected = requests.filter((r) => r.status === "rejected").length;
    return {
      all: requests.length,
      pending,
      approved,
      rejected,
    };
  }, [requests]);

  // تصفية الطلبات حسب التبويب والبحث
  const filteredRequests = React.useMemo(() => {
    return requests.filter((req) => {
      if (activeTab !== "all" && req.status !== activeTab) {
        return false;
      }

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
          message: `تم اعتماد إيصال الصنايعي (${req.technician_name}) وتمديد اشتراكه بنجاح.`,
        });
        setSelectedRequest(null);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل اعتماد الطلب",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء معالجة الطلب",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // رفض الإيصال
  const handleReject = async (
    req: SubscriptionRequestItem,
    adminNote: string
  ) => {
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
          message: `تم رفض إيصال الصنايعي (${req.technician_name}) وتسجيل سبب الرفض.`,
        });
        setSelectedRequest(null);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل رفض الطلب",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء رفض الطلب",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const tabs: {
    id: SubscriptionTabType;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "all", label: "الكل", count: counts.all, icon: Receipt },
    { id: "pending", label: "قيد المراجعة", count: counts.pending, icon: Clock },
    { id: "approved", label: "المقبولة", count: counts.approved, icon: CheckCircle2 },
    { id: "rejected", label: "المرفوضة", count: counts.rejected, icon: XCircle },
  ];

  return (
    <div className="space-y-5">
      {/* رسالة التنبيه إن وجدت */}
      {feedback && (
        <div
          role="alert"
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 border ${
            feedback.type === "success"
              ? "bg-action/15 border-action text-foreground"
              : "bg-danger/15 border-danger text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <Check className="size-5 text-action shrink-0" />
            ) : (
              <AlertCircle className="size-5 text-danger shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs hover:opacity-75 cursor-pointer underline"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* التبويبات وأدوات البحث */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* التبويبات */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border md:border-b-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-accent text-on-accent shadow-xs"
                    : "bg-card text-muted-foreground hover:bg-elevated hover:text-foreground border border-border"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-elevated text-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* شريط البحث */}
        <div className="relative w-full md:w-72">
          <Input
            aria-label="البحث في طلبات الاشتراكات"
            placeholder="بحث بالاسم أو الهاتف أو المهنة…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs min-h-10 pe-9"
          />
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
        </div>
      </div>

      {/* جدول وبطاقات الطلبات */}
      <SubscriptionsTable
        requests={filteredRequests}
        onViewReceipt={(req) => setSelectedRequest(req)}
      />

      {/* مودال معاينة الإيصال */}
      <ReceiptModal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        request={selectedRequest}
        onApprove={handleApprove}
        onReject={handleReject}
        isProcessing={isProcessing}
      />
    </div>
  );
};
