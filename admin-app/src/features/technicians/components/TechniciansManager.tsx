"use client";

import * as React from "react";
import { Search, Users, Clock, CheckCircle2, XCircle, AlertCircle, Check } from "lucide-react";
import { Input } from "@/components/ui";
import { TechniciansTable } from "./TechniciansTable";
import { VerificationModal } from "./VerificationModal";
import { ExtendSubscriptionModal } from "./ExtendSubscriptionModal";
import type { TechnicianListItem, VerificationStatus } from "../queries";
import {
  approveTechnicianAction,
  rejectTechnicianAction,
  toggleTechnicianActiveAction,
  manualExtendSubscriptionAction,
} from "../actions";

export interface TechniciansManagerProps {
  initialTechnicians: TechnicianListItem[];
}

export type TabType = "all" | VerificationStatus;

export const TechniciansManager: React.FC<TechniciansManagerProps> = ({
  initialTechnicians,
}) => {
  const [technicians, setTechnicians] =
    React.useState<TechnicianListItem[]>(initialTechnicians);
  const [activeTab, setActiveTab] = React.useState<TabType>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  // حالات النوافذ المنبثقة
  const [verificationModalTech, setVerificationModalTech] =
    React.useState<TechnicianListItem | null>(null);
  const [extendModalTech, setExtendModalTech] =
    React.useState<TechnicianListItem | null>(null);

  // حالة التحميل أثناء العمليات
  const [isProcessing, setIsProcessing] = React.useState(false);

  // التنبيهات
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // تحديث القائمة عندما تتغير الـ props الأولية
  React.useEffect(() => {
    setTechnicians(initialTechnicians);
  }, [initialTechnicians]);

  // إخفاء التنبيه تلقائياً بعد 6 ثوانٍ
  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // إحصائيات التبويبات
  const counts = React.useMemo(() => {
    const pending = technicians.filter((t) => t.verification_status === "pending").length;
    const approved = technicians.filter((t) => t.verification_status === "approved").length;
    const rejected = technicians.filter((t) => t.verification_status === "rejected").length;
    return {
      all: technicians.length,
      pending,
      approved,
      rejected,
    };
  }, [technicians]);

  // تصفية البيانات بحسب التبويب النشط ومصطلح البحث
  const filteredTechnicians = React.useMemo(() => {
    return technicians.filter((tech) => {
      // 1) فلترة التبويب
      if (activeTab !== "all" && tech.verification_status !== activeTab) {
        return false;
      }

      // 2) فلترة البحث
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        tech.full_name.toLowerCase().includes(q) ||
        tech.phone.includes(q) ||
        tech.whatsapp.includes(q) ||
        tech.category_name.toLowerCase().includes(q) ||
        tech.area_name.toLowerCase().includes(q)
      );
    });
  }, [technicians, activeTab, searchQuery]);

  // اعتماد وتوثيق الصنايعي
  const handleApprove = async (tech: TechnicianListItem) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await approveTechnicianAction(tech.id);
      if (res.success) {
        const newEndsAt = res.data?.subscription_ends_at || null;
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  verification_status: "approved",
                  rejection_reason: null,
                  subscription_ends_at: newEndsAt,
                  days_remaining: newEndsAt ? 30 : item.days_remaining,
                  is_subscription_active: true,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم اعتماد وتوثيق الصنايعي (${tech.full_name}) بنجاح ومنحه 30 يوماً فترة تجريبية مجانية.`,
        });
        setVerificationModalTech(null);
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

  // رفض توثيق الصنايعي مع سبب
  const handleReject = async (tech: TechnicianListItem, reason: string) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await rejectTechnicianAction(tech.id, reason);
      if (res.success) {
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  verification_status: "rejected",
                  rejection_reason: reason,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم رفض توثيق الصنايعي (${tech.full_name}) وتوضيح السبب.`,
        });
        setVerificationModalTech(null);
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

  // تمديد الاشتراك يدوياً
  const handleExtendSubscription = async (
    tech: TechnicianListItem,
    days: number
  ) => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await manualExtendSubscriptionAction(tech.id, days);
      if (res.success && res.data) {
        const newEndsAt = res.data.subscription_ends_at;
        const diffDays = Math.ceil(
          (new Date(newEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );
        setTechnicians((prev) =>
          prev.map((item) =>
            item.id === tech.id
              ? {
                  ...item,
                  subscription_ends_at: newEndsAt,
                  days_remaining: diffDays,
                  is_subscription_active: true,
                }
              : item
          )
        );
        setFeedback({
          type: "success",
          message: `تم تمديد اشتراك الصنايعي (${tech.full_name}) لمدة ${days} يوماً بنجاح.`,
        });
        setExtendModalTech(null);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل تمديد الاشتراك",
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

  // تبديل تفعيل الحساب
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
          message: res.error || "فشل تغيير حالة تفعيل الحساب",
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

  const tabs: { id: TabType; label: string; count: number; icon: React.ReactNode }[] = [
    {
      id: "all",
      label: "الكل",
      count: counts.all,
      icon: <Users className="size-4 shrink-0" />,
    },
    {
      id: "pending",
      label: "قيد المراجعة",
      count: counts.pending,
      icon: <Clock className="size-4 shrink-0 text-warning" />,
    },
    {
      id: "approved",
      label: "الموثقون",
      count: counts.approved,
      icon: <CheckCircle2 className="size-4 shrink-0 text-action" />,
    },
    {
      id: "rejected",
      label: "المرفوضون",
      count: counts.rejected,
      icon: <XCircle className="size-4 shrink-0 text-danger" />,
    },
  ];

  return (
    <div className="space-y-4">
      {/* رسالة التنبيه الإدارية */}
      {feedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs md:text-sm font-medium transition-all ${
            feedback.type === "success"
              ? "bg-action/10 border-action/30 text-foreground"
              : "bg-danger/10 border-danger/30 text-danger"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <Check className="size-4 text-action shrink-0" />
            ) : (
              <AlertCircle className="size-4 text-danger shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* شريط التحكم: التبويبات ومربع البحث */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-card border border-border rounded-xl p-3 shadow-xs">
        {/* التبويبات */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-accent text-on-accent shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-elevated"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-elevated text-muted-foreground border border-border"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* حقل البحث */}
        <div className="relative w-full md:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم، الهاتف، المهنة..."
            className="text-xs min-h-10 pr-9"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* جدول / كروت الصنايعية */}
      <TechniciansTable
        technicians={filteredTechnicians}
        onOpenVerification={(tech) => setVerificationModalTech(tech)}
        onOpenExtend={(tech) => setExtendModalTech(tech)}
        onToggleActive={handleToggleActive}
        isProcessing={isProcessing}
      />

      {/* نافذة فحص البطاقة والتوثيق */}
      <VerificationModal
        isOpen={Boolean(verificationModalTech)}
        onClose={() => setVerificationModalTech(null)}
        technician={verificationModalTech}
        onApprove={handleApprove}
        onReject={handleReject}
        isProcessing={isProcessing}
      />

      {/* نافذة تمديد الاشتراك */}
      <ExtendSubscriptionModal
        isOpen={Boolean(extendModalTech)}
        onClose={() => setExtendModalTech(null)}
        technician={extendModalTech}
        onConfirmExtend={handleExtendSubscription}
        isProcessing={isProcessing}
      />
    </div>
  );
};
