"use client";

import * as React from "react";
import {
  ShieldCheck,
  BadgeCheck,
  BarChart3,
  CalendarPlus,
  CalendarX,
  Pencil,
  Phone,
  PhoneForwarded,
  Power,
  BellRing,
  Trash2,
} from "lucide-react";
import type { TechnicianListItem } from "../types";
import {
  DEFAULT_EXPIRING_SOON_DAYS,
  formatExpiryReminderWhatsAppUrl,
  isSameCairoDay,
  isTechnicianExpiringSoon,
} from "../utils";

export interface TechnicianRowActionsProps {
  tech: TechnicianListItem;
  layout?: "table" | "card";
  expiringSoonDays?: number;
  isGlobalContactOverrideEnabled?: boolean;
  onOpenEdit: (tech: TechnicianListItem) => void;
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenEngagement: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onOpenCancelSubscription: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  onToggleVerified: (tech: TechnicianListItem) => void;
  onToggleContactOverride: (tech: TechnicianListItem) => void;
  onMarkExpiryReminded: (tech: TechnicianListItem) => void;
  onOpenDelete: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

export const TechnicianRowActions: React.FC<TechnicianRowActionsProps> = ({
  tech,
  layout = "table",
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
  isGlobalContactOverrideEnabled = false,
  onOpenEdit,
  onOpenVerification,
  onOpenEngagement,
  onOpenExtend,
  onOpenCancelSubscription,
  onToggleActive,
  onToggleVerified,
  onToggleContactOverride,
  onMarkExpiryReminded,
  onOpenDelete,
  isProcessing,
}) => {
  const showExpiryReminder = isTechnicianExpiringSoon(tech, expiringSoonDays);
  const remindedToday = isSameCairoDay(tech.last_expiry_reminder_at);
  const reminderUrl = showExpiryReminder
    ? formatExpiryReminderWhatsAppUrl(tech)
    : "";
  const isUnclaimed = tech.user_id === null;
  const hasActiveSubscription = tech.is_subscription_active;

  const btnBase =
    layout === "table"
      ? "min-h-10 min-w-10 inline-flex items-center justify-center p-2 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      : "min-h-11 py-2 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

  const showLabels = layout === "card";

  return (
    <div
      className={
        layout === "table"
          ? "flex items-center justify-end gap-1 flex-wrap"
          : "grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border"
      }
    >
      {/* 1) تعديل بيانات الصنايعي */}
      <button
        type="button"
        onClick={() => onOpenEdit(tech)}
        disabled={isProcessing}
        aria-label={`تعديل بيانات الصنايعي ${tech.full_name}`}
        title="تعديل البيانات"
        className={`${btnBase} bg-elevated hover:bg-popover border-border text-foreground hover:text-accent hover:border-accent`}
      >
        <Pencil className="size-4 shrink-0" aria-hidden="true" />
        {showLabels && <span>تعديل</span>}
      </button>

      {/* 2) تبديل شارة التوثيق اليدوي (موثق) */}
      <button
        type="button"
        onClick={() => onToggleVerified(tech)}
        disabled={isProcessing}
        aria-label={
          tech.is_verified
            ? `إزالة شارة موثق عن ${tech.full_name}`
            : `منح شارة موثق لـ ${tech.full_name}`
        }
        title={tech.is_verified ? "موثق — اضغط لإلغاء التوثيق" : "منح شارة موثق"}
        className={`${btnBase} ${
          tech.is_verified
            ? "bg-accent text-on-accent border-accent hover:opacity-90"
            : "bg-elevated hover:bg-popover border-border text-foreground hover:border-accent"
        }`}
      >
        <BadgeCheck
          className={`size-4 shrink-0 ${tech.is_verified ? "" : "text-accent"}`}
          aria-hidden="true"
        />
        {showLabels && <span>{tech.is_verified ? "موثق ✓" : "توثيق"}</span>}
      </button>

      {/* 2) فحص البطاقة والاعتماد */}
      <button
        type="button"
        onClick={() => onOpenVerification(tech)}
        disabled={isProcessing}
        aria-label={`فحص ومعاينة بطاقة الصنايعي ${tech.full_name}`}
        title="فحص ومعاينة البطاقة"
        className={`${btnBase} bg-elevated hover:bg-popover border-border text-foreground hover:border-accent`}
      >
        <ShieldCheck className="size-4 shrink-0 text-accent" aria-hidden="true" />
        {showLabels && <span>البطاقة</span>}
      </button>

      {/* 3) إحصائيات التفاعل */}
      <button
        type="button"
        onClick={() => onOpenEngagement(tech)}
        disabled={isProcessing}
        aria-label={`إحصائيات تفاعل الصنايعي ${tech.full_name}`}
        title="إحصائيات المشاهدات والتواصل"
        className={`${btnBase} bg-elevated hover:bg-popover border-border text-foreground hover:border-chart-1`}
      >
        <BarChart3 className="size-4 shrink-0 text-chart-1" aria-hidden="true" />
        {showLabels && <span>الإحصائيات</span>}
      </button>

      {/* 4) تمديد الاشتراك */}
      <button
        type="button"
        onClick={() => onOpenExtend(tech)}
        disabled={isProcessing}
        aria-label={`تمديد اشتراك الصنايعي ${tech.full_name}`}
        title="تمديد الاشتراك"
        className={`${btnBase} bg-elevated hover:bg-popover border-border text-foreground hover:border-action`}
      >
        <CalendarPlus className="size-4 shrink-0 text-action" aria-hidden="true" />
        {showLabels && <span>تمديد</span>}
      </button>

      {/* 4b) إلغاء الاشتراك النشط */}
      {hasActiveSubscription && (
        <button
          type="button"
          onClick={() => onOpenCancelSubscription(tech)}
          disabled={isProcessing}
          aria-label={`إلغاء اشتراك الصنايعي ${tech.full_name}`}
          title="إلغاء الاشتراك"
          className={`${btnBase} bg-elevated hover:bg-danger/15 border-border text-foreground hover:border-danger/40`}
        >
          <CalendarX className="size-4 shrink-0 text-danger" aria-hidden="true" />
          {showLabels && <span>إلغاء الاشتراك</span>}
        </button>
      )}

      {/* 5) تذكير انتهاء الاشتراك عبر واتساب */}
      {showExpiryReminder && reminderUrl && (
        <a
          href={reminderUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onMarkExpiryReminded(tech)}
          aria-label={`إرسال تذكير تجديد واتساب لـ ${tech.full_name}`}
          title={
            remindedToday
              ? "تم إرسال تذكير اليوم — اضغط لإعادة الإرسال"
              : "تذكير بانتهاء الاشتراك عبر واتساب"
          }
          className={`${btnBase} ${
            remindedToday
              ? "bg-action/15 border-action/40 text-foreground hover:bg-action/25"
              : "bg-warning text-on-warning border-warning hover:opacity-90"
          }`}
        >
          <BellRing
            className={`size-4 shrink-0 ${remindedToday ? "text-action" : ""}`}
            aria-hidden="true"
          />
          {showLabels && (
            <span>{remindedToday ? "تم التذكير" : "تذكير واتساب"}</span>
          )}
        </a>
      )}

      {/* 6) استثناء تحويل مكالمات التواصل */}
      <button
        type="button"
        onClick={() => onToggleContactOverride(tech)}
        disabled={isProcessing}
        aria-label={
          tech.bypass_contact_override
            ? `تحويل مكالمات الصنايعي ${tech.full_name} لأرقام الإدارة`
            : `استثناء الصنايعي ${tech.full_name} لاستقبال المكالمات على رقمه مباشرة`
        }
        title={
          tech.bypass_contact_override
            ? "يستقبل على رقمه مباشرة — اضغط للتحويل لأرقام الإدارة"
            : isGlobalContactOverrideEnabled
              ? "موجّه لأرقام الإدارة — اضغط للاستثناء برقم الفني"
              : "سيتبع أرقام الإدارة عند تفعيل الميزة — اضغط للاستثناء المسبق"
        }
        className={`${btnBase} ${
          tech.bypass_contact_override
            ? "bg-action/15 border-action/40 text-foreground hover:bg-action/25"
            : isGlobalContactOverrideEnabled
              ? "bg-warning/15 border-warning/40 text-foreground hover:bg-warning/25"
              : "bg-elevated hover:bg-popover border-border text-foreground hover:border-warning"
        }`}
      >
        {tech.bypass_contact_override ? (
          <Phone className="size-4 shrink-0 text-action" aria-hidden="true" />
        ) : (
          <PhoneForwarded
            className={`size-4 shrink-0 ${
              isGlobalContactOverrideEnabled
                ? "text-warning"
                : "text-muted-foreground"
            }`}
            aria-hidden="true"
          />
        )}
        {showLabels && (
          <span>
            {tech.bypass_contact_override ? "مكالمات: رقم الفني" : "مكالمات: الإدارة"}
          </span>
        )}
      </button>

      {/* 7) تبديل التفعيل */}
      <button
        type="button"
        onClick={() => onToggleActive(tech)}
        disabled={isProcessing}
        aria-label={
          tech.is_active
            ? `تعطيل حساب الصنايعي ${tech.full_name}`
            : `تنشيط حساب الصنايعي ${tech.full_name}`
        }
        title={tech.is_active ? "تعطيل الحساب" : "تنشيط الحساب"}
        className={`${btnBase} ${
          tech.is_active
            ? "bg-elevated hover:bg-popover border-border text-foreground hover:border-danger"
            : "bg-action/15 border-action/40 text-foreground hover:bg-action/25"
        }`}
      >
        <Power
          className={`size-4 shrink-0 ${
            tech.is_active ? "text-muted-foreground" : "text-action"
          }`}
          aria-hidden="true"
        />
        {showLabels && <span>{tech.is_active ? "تعطيل" : "تنشيط"}</span>}
      </button>

      {/* 7) حذف نهائي للصنايعي */}
      <button
        type="button"
        onClick={() => onOpenDelete(tech)}
        disabled={isProcessing}
        aria-label={`حذف الصنايعي ${tech.full_name} نهائياً`}
        title={isUnclaimed ? "حذف نهائي (سجل مُضاف إدارياً)" : "حذف نهائي"}
        className={`${btnBase} bg-elevated hover:bg-danger/15 border-border text-foreground hover:border-danger/40`}
      >
        <Trash2 className="size-4 shrink-0 text-danger" aria-hidden="true" />
        {showLabels && <span>حذف نهائي</span>}
      </button>
    </div>
  );
};
