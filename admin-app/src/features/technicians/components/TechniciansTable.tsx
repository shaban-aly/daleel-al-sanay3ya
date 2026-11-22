"use client";

import * as React from "react";
import {
  ShieldCheck,
  CalendarPlus,
  Power,
  Phone,
  MessageSquare,
  AlertCircle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui";
import type { TechnicianListItem } from "../queries";

export interface TechniciansTableProps {
  technicians: TechnicianListItem[];
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

function formatDaysRemaining(tech: TechnicianListItem) {
  if (!tech.subscription_ends_at) {
    return {
      label: "بدون اشتراك",
      variant: "expired" as const,
      isWarning: true,
    };
  }

  const days = tech.days_remaining;
  if (days === null || days <= 0) {
    return {
      label: "منتهي الصلاحية",
      variant: "expired" as const,
      isWarning: true,
    };
  }

  if (days <= 7) {
    return {
      label: `متبقي ${days} يوم (أوشك)`,
      variant: "pending" as const,
      isWarning: true,
    };
  }

  return {
    label: `متبقي ${days} يوم`,
    variant: "approved" as const,
    isWarning: false,
  };
}

export const TechniciansTable: React.FC<TechniciansTableProps> = ({
  technicians,
  onOpenVerification,
  onOpenExtend,
  onToggleActive,
  isProcessing,
}) => {
  if (technicians.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="size-10 text-muted-foreground mx-auto" />
        <h3 className="text-base font-bold text-foreground">
          لا يوجد صنايعية في هذه القائمة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على أي نتائج مطابقة لمعايير البحث والفلترة المحددة.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1) عرض الجدول للشاشات المتوسطة والكبيرة */}
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th className="py-3 px-4">الصنايعي</th>
              <th className="py-3 px-4">المهنة والمنطقة</th>
              <th className="py-3 px-4">حالة التوثيق</th>
              <th className="py-3 px-4">صلاحية الاشتراك</th>
              <th className="py-3 px-4">حالة الحساب</th>
              <th className="py-3 px-4 text-left">إجراءات سريعة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {technicians.map((tech) => {
              const subStatus = formatDaysRemaining(tech);
              const whatsappUrl = `https://wa.me/20${tech.whatsapp.replace(/^[0+]/, "")}`;

              return (
                <tr
                  key={tech.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  {/* بيانات الصنايعي والتواصل */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-accent/15 text-accent font-bold flex items-center justify-center shrink-0 text-sm overflow-hidden border border-border">
                        {tech.full_avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={tech.full_avatar_url}
                            alt={tech.full_name}
                            className="size-full object-cover"
                          />
                        ) : (
                          tech.full_name.slice(0, 1)
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-foreground">
                          {tech.full_name}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <a
                            href={`tel:${tech.phone}`}
                            className="font-mono flex items-center gap-1 hover:text-accent"
                            dir="ltr"
                          >
                            <Phone className="size-3 shrink-0" />
                            <span>{tech.phone}</span>
                          </a>
                          <span>•</span>
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-action hover:underline flex items-center gap-1 font-mono"
                            dir="ltr"
                            title="محادثة واتساب"
                          >
                            <MessageSquare className="size-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* المهنة والمنطقة */}
                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">
                      {tech.category_name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {tech.area_name}
                    </div>
                  </td>

                  {/* شارة التوثيق */}
                  <td className="py-3 px-4">
                    <div className="flex flex-col items-start gap-1">
                      <Badge variant={tech.verification_status} />
                      {tech.verification_status === "rejected" && tech.rejection_reason && (
                        <span
                          className="text-[11px] text-danger max-w-[150px] truncate block"
                          title={tech.rejection_reason}
                        >
                          {tech.rejection_reason}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* عداد الاشتراك */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {tech.is_subscription_active ? (
                        <CheckCircle2 className="size-3.5 text-action shrink-0" />
                      ) : (
                        <Clock className="size-3.5 text-muted-foreground shrink-0" />
                      )}
                      <span
                        className={
                          subStatus.isWarning
                            ? "text-muted-foreground font-normal"
                            : "text-foreground"
                        }
                      >
                        {subStatus.label}
                      </span>
                    </div>
                  </td>

                  {/* حالة التفعيل */}
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${
                        tech.is_active
                          ? "bg-action/10 text-action border-action/20"
                          : "bg-elevated text-muted-foreground border-border-strong"
                      }`}
                    >
                      {tech.is_active ? "نشط" : "معطل"}
                    </span>
                  </td>

                  {/* أزرار الإجراءات */}
                  <td className="py-3 px-4 text-left">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* زر فحص البطاقة والتوثيق */}
                      <button
                        type="button"
                        onClick={() => onOpenVerification(tech)}
                        disabled={isProcessing}
                        title="فحص ومعاينة البطاقة"
                        className="p-1.5 rounded-lg bg-elevated hover:bg-popover border border-border text-accent hover:border-accent transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="size-4" />
                      </button>

                      {/* زر تمديد الاشتراك */}
                      <button
                        type="button"
                        onClick={() => onOpenExtend(tech)}
                        disabled={isProcessing}
                        title="تمديد الاشتراك 30 يوماً"
                        className="p-1.5 rounded-lg bg-elevated hover:bg-popover border border-border text-action hover:border-action transition-colors cursor-pointer"
                      >
                        <CalendarPlus className="size-4" />
                      </button>

                      {/* زر تبديل التفعيل (تعطيل/تنشيط) */}
                      <button
                        type="button"
                        onClick={() => onToggleActive(tech)}
                        disabled={isProcessing}
                        title={tech.is_active ? "تعطيل الحساب" : "تنشيط الحساب"}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          tech.is_active
                            ? "bg-elevated hover:bg-popover border-border text-muted-foreground hover:text-danger"
                            : "bg-action/10 border-action/30 text-action hover:bg-action/20"
                        }`}
                      >
                        <Power className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 2) عرض الكروت للموبايل والشاشات الصغيرة */}
      <div className="md:hidden space-y-3">
        {technicians.map((tech) => {
          const subStatus = formatDaysRemaining(tech);
          const whatsappUrl = `https://wa.me/20${tech.whatsapp.replace(/^[0+]/, "")}`;

          return (
            <div
              key={tech.id}
              className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="size-10 rounded-full bg-accent/15 text-accent font-bold flex items-center justify-center shrink-0 text-sm overflow-hidden border border-border">
                    {tech.full_avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tech.full_avatar_url}
                        alt={tech.full_name}
                        className="size-full object-cover"
                      />
                    ) : (
                      tech.full_name.slice(0, 1)
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">
                      {tech.full_name}
                    </h4>
                    <span className="text-xs text-muted-foreground block">
                      {tech.category_name} — {tech.area_name}
                    </span>
                  </div>
                </div>

                <Badge variant={tech.verification_status} />
              </div>

              <div className="flex items-center justify-between text-xs py-2 border-y border-border">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">صلاحية الاشتراك:</span>
                  <span className="font-semibold text-foreground">
                    {subStatus.label}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                    tech.is_active
                      ? "bg-action/10 text-action border-action/20"
                      : "bg-elevated text-muted-foreground border-border-strong"
                  }`}
                >
                  {tech.is_active ? "نشط" : "معطل"}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <a
                  href={`tel:${tech.phone}`}
                  className="font-mono flex items-center gap-1 hover:text-accent"
                  dir="ltr"
                >
                  <Phone className="size-3 text-accent shrink-0" />
                  <span>{tech.phone}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-action hover:underline flex items-center gap-1 font-mono"
                  dir="ltr"
                >
                  <MessageSquare className="size-3 shrink-0" />
                  <span>واتساب</span>
                </a>
              </div>

              {/* أزرار الإجراءات على الموبايل */}
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border">
                <button
                  type="button"
                  onClick={() => onOpenVerification(tech)}
                  disabled={isProcessing}
                  className="py-2 px-2 rounded-lg bg-elevated hover:bg-popover border border-border text-accent text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>البطاقة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenExtend(tech)}
                  disabled={isProcessing}
                  className="py-2 px-2 rounded-lg bg-elevated hover:bg-popover border border-border text-action text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <CalendarPlus className="size-3.5" />
                  <span>تمديد</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleActive(tech)}
                  disabled={isProcessing}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    tech.is_active
                      ? "bg-elevated hover:bg-popover border-border text-muted-foreground hover:text-danger"
                      : "bg-action/10 border-action/30 text-action"
                  }`}
                >
                  <Power className="size-3.5" />
                  <span>{tech.is_active ? "تعطيل" : "تنشيط"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
