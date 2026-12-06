"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  PhoneCall,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";

export interface OverviewEngagementCardProps {
  totalViews30d: number;
  totalContactClicks30d: number;
  expiringSoonCount: number;
  expiringSoonDays: number;
}

export const OverviewEngagementCard: React.FC<OverviewEngagementCardProps> = ({
  totalViews30d,
  totalContactClicks30d,
  expiringSoonCount,
  expiringSoonDays,
}) => {
  const hasExpiring = expiringSoonCount > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
      {/* بطاقة إحصائيات التفاعل لآخر 30 يوماً */}
      <div className="lg:col-span-2 bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-foreground">
              نشاط الدليل خلال آخر{" "}
              <span dir="ltr" className="tabular-nums">
                30
              </span>{" "}
              يوماً
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              إجمالي زيارات ملفات الصنايعية ونقرات الاتصال والواتساب
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-elevated text-chart-label border border-border shrink-0">
            <span>آخر</span>
            <span dir="ltr" className="tabular-nums">
              30
            </span>
            <span>يوم</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-elevated border border-border rounded-xl p-3 sm:p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-chart-1/15 text-chart-1 border border-chart-1/25 flex items-center justify-center shrink-0">
              <Eye className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground truncate">
                مشاهدات الملفات
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {totalViews30d.toLocaleString("en-US")}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-elevated border border-border rounded-xl p-3 sm:p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-chart-2/15 text-chart-2 border border-chart-2/25 flex items-center justify-center shrink-0">
              <PhoneCall className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground truncate">
                نقرات التواصل
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {totalContactClicks30d.toLocaleString("en-US")}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* بطاقة الاشتراكات القريبة من الانتهاء */}
      <Link
        href="/technicians?tab=expiring"
        className="group bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5 flex flex-col justify-between transition-[background-color,border-color,box-shadow] duration-200 hover:shadow-md hover:border-border-strong hover:bg-elevated/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div
            className={`size-10 sm:size-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform motion-reduce:transform-none group-hover:scale-105 ${
              hasExpiring
                ? "bg-warning/15 text-warning border-warning/25"
                : "bg-elevated text-muted-foreground border-border-strong"
            }`}
          >
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${
              hasExpiring
                ? "bg-warning text-on-warning"
                : "bg-elevated text-muted-foreground border border-border-strong"
            }`}
          >
            {hasExpiring ? "أوشك على الانتهاء" : "لا يوجد تنبيه"}
          </span>
        </div>

        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            اشتراكات تنتهي خلال{" "}
            <span dir="ltr" className="tabular-nums">
              {expiringSoonDays}
            </span>{" "}
            أيام
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
            <span dir="ltr" className="tabular-nums">
              {expiringSoonCount}
            </span>
          </p>
          <p className="text-xs text-muted-foreground line-clamp-2 pt-0.5">
            صنايعية نشطون ومعتمدون يُنصح بتذكيرهم للتجديد قبل التوقف
          </p>
        </div>

        <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-xs font-semibold text-accent">
          <span className="group-hover:underline">إرسال تذكير التجديد</span>
          <ArrowUpRight
            className="size-4 rtl:-scale-x-100 transition-transform duration-200 motion-reduce:transform-none group-hover:translate-y-[-2px] rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </Link>
    </div>
  );
};
