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
  Sparkles,
} from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { TechniciansCards } from "./TechniciansCards";
import type { TechnicianListItem } from "../queries";

export interface TechniciansTableProps {
  technicians: TechnicianListItem[];
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

function formatDaysRemaining(tech: TechnicianListItem): {
  label: React.ReactNode;
  variant: "expired" | "pending" | "approved";
  isWarning: boolean;
} {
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
      label: (
        <span>
          متبقي <span dir="ltr" className="tabular-nums font-mono">{days}</span> يوم (أوشك)
        </span>
      ),
      variant: "pending" as const,
      isWarning: true,
    };
  }

  return {
    label: (
      <span>
        متبقي <span dir="ltr" className="tabular-nums font-mono">{days}</span> يوم
      </span>
    ),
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
        <AlertCircle className="size-10 text-muted-foreground mx-auto" aria-hidden="true" />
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
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">الصنايعي</th>
              <th scope="col" className="py-3 px-4">المهنة والمنطقة</th>
              <th scope="col" className="py-3 px-4">حالة التوثيق</th>
              <th scope="col" className="py-3 px-4">صلاحية الاشتراك</th>
              <th scope="col" className="py-3 px-4">حالة الحساب</th>
              <th scope="col" className="py-3 px-4 text-end">إجراءات سريعة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {technicians.map((tech) => {
              const subStatus = formatDaysRemaining(tech);
              const whatsappNumber = tech.whatsapp.startsWith("20")
                ? tech.whatsapp
                : `20${tech.whatsapp.replace(/^[0+]/, "")}`;
              const whatsappUrl = `https://wa.me/${whatsappNumber}`;
              const isAdminManaged = tech.user_id === null;

              return (
                <tr
                  key={tech.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  {/* بيانات الصنايعي والتواصل */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10 border border-border">
                        {tech.full_avatar_url && (
                          <AvatarImage
                            src={tech.full_avatar_url}
                            alt={tech.full_name}
                          />
                        )}
                        <AvatarFallback className="bg-accent/15 text-accent">
                          {tech.full_name.slice(0, 1)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground">
                            {tech.full_name}
                          </span>
                          {isAdminManaged && (
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold bg-accent/15 text-accent border border-accent/20">
                              <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                              <span>مُضاف من الإدارة</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <a
                            href={`tel:${tech.phone}`}
                            className="font-mono tabular-nums flex items-center gap-1 hover:text-accent"
                            dir="ltr"
                          >
                            <Phone className="size-3 shrink-0" aria-hidden="true" />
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
                            <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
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
                        <CheckCircle2 className="size-3.5 text-action shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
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
                  <td className="py-3 px-4 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* زر فحص البطاقة والتوثيق */}
                      <button
                        type="button"
                        onClick={() => onOpenVerification(tech)}
                        disabled={isProcessing}
                        aria-label={`فحص ومعاينة بطاقة الصنايعي ${tech.full_name}`}
                        title="فحص ومعاينة البطاقة"
                        className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-elevated hover:bg-popover border border-border text-accent hover:border-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                      </button>

                      {/* زر تمديد الاشتراك */}
                      <button
                        type="button"
                        onClick={() => onOpenExtend(tech)}
                        disabled={isProcessing}
                        aria-label={`تمديد اشتراك الصنايعي ${tech.full_name}`}
                        title="تمديد الاشتراك"
                        className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-elevated hover:bg-popover border border-border text-action hover:border-action transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
                      </button>

                      {/* زر تبديل التفعيل (تعطيل/تنشيط) */}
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
                        className={`min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          tech.is_active
                            ? "bg-elevated hover:bg-popover border-border text-muted-foreground hover:text-danger"
                            : "bg-action/10 border-action/30 text-action hover:bg-action/20"
                        }`}
                      >
                        <Power className="size-4 shrink-0" aria-hidden="true" />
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
      <TechniciansCards
        technicians={technicians}
        onOpenVerification={onOpenVerification}
        onOpenExtend={onOpenExtend}
        onToggleActive={onToggleActive}
        isProcessing={isProcessing}
      />
    </div>
  );
};
