"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Receipt,
  Users,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Star,
  UserCheck,
  ClipboardList,
} from "lucide-react";
import type { OverviewMetrics } from "../types";
import { OverviewEngagementCard } from "./OverviewEngagementCard";

export interface OverviewCardsProps {
  metrics: OverviewMetrics;
}

export const OverviewCards: React.FC<OverviewCardsProps> = ({ metrics }) => {
  const cards = [
    {
      title: "طلبات الاعتماد المعلقة",
      value: metrics.pendingVerifications,
      description: "صنايعية بانتظار مراجعة بيانات البطاقة",
      href: "/technicians?tab=pending",
      icon: ShieldAlert,
      tag: metrics.pendingVerifications > 0 ? "تتطلب إجراء" : "مستقر",
      tagClass:
        metrics.pendingVerifications > 0
          ? "bg-warning text-on-warning"
          : "bg-elevated text-muted-foreground border border-border-strong",
      iconBoxClass: "bg-warning/15 text-warning border-warning/25",
    },
    {
      title: "إيصالات الاشتراكات المعلقة",
      value: metrics.pendingReceipts,
      description: "إيصالات دفع مرفوعة بانتظار التحقق",
      href: "/subscriptions?tab=pending",
      icon: Receipt,
      tag: metrics.pendingReceipts > 0 ? "تتطلب إجراء" : "مستقر",
      tagClass:
        metrics.pendingReceipts > 0
          ? "bg-warning text-on-warning"
          : "bg-elevated text-muted-foreground border border-border-strong",
      iconBoxClass: "bg-warning/15 text-warning border-warning/25",
    },
    {
      title: "الصنايعية النشطون",
      value: metrics.activeTechnicians,
      description: "حسابات معتمدة باشتراك سارٍ معروضة بالدليل",
      href: "/technicians?tab=approved&sub=active",
      icon: Users,
      tag: "نشط",
      tagClass: "bg-action text-on-action",
      iconBoxClass: "bg-action/15 text-action border-action/25",
    },
    {
      title: "الاشتراكات المنتهية",
      value: metrics.expiredSubscriptions,
      description: "حسابات متوقفة لانتهاء فترة الاشتراك",
      href: "/technicians?tab=approved&sub=expired",
      icon: Clock,
      tag: "متوقف",
      tagClass: "bg-elevated text-muted-foreground border border-border-strong",
      iconBoxClass: "bg-elevated text-muted-foreground border-border-strong",
    },
  ];

  // حساب نسبة الاشتراكات النشطة
  const totalSubscribers =
    metrics.activeTechnicians + metrics.expiredSubscriptions;
  const activePercentage =
    totalSubscribers > 0
      ? Math.round((metrics.activeTechnicians / totalSubscribers) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1) شبكة البطاقات الأربع (عمودان متناسقان على الموبايل و 4 على الشاشات الكبيرة) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 flex flex-col justify-between transition-[background-color,border-color,box-shadow] duration-200 hover:shadow-md hover:border-border-strong hover:bg-elevated/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {/* ترويسة الكارت: الأيقونة والشارة */}
              <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4">
                <div
                  className={`size-9 sm:size-11 rounded-lg sm:rounded-xl border flex items-center justify-center shrink-0 transition-transform motion-reduce:transform-none group-hover:scale-105 ${card.iconBoxClass}`}
                >
                  <Icon className="size-4 sm:size-5" aria-hidden="true" />
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] sm:text-xs font-bold shrink-0 ${card.tagClass}`}
                >
                  {card.tag}
                </span>
              </div>

              {/* الأرقام والخطوط الإحصائية */}
              <div className="space-y-0.5 sm:space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground leading-snug">
                  {card.title}
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold text-foreground">
                  <span dir="ltr" className="tabular-nums">
                    {card.value}
                  </span>
                </p>
                <p className="hidden sm:block text-xs text-muted-foreground pt-1 line-clamp-2">
                  {card.description}
                </p>
              </div>

              {/* أسفل الكارت: مؤشر الانتقال التفاعلي وسهم النقر المتجاوب */}
              <div className="pt-2.5 sm:pt-4 mt-2.5 sm:mt-4 border-t border-border flex items-center justify-between text-[11px] sm:text-xs font-semibold text-accent">
                <span className="transition-colors group-hover:underline">عرض التفاصيل</span>
                <ArrowUpRight className="size-3.5 sm:size-4 rtl:-scale-x-100 transition-transform duration-200 motion-reduce:transform-none group-hover:translate-y-[-2px] rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* 2) بطاقة التفاعل لـ 30 يوماً وبطاقة الاشتراكات القريبة من الانتهاء */}
      <OverviewEngagementCard
        totalViews30d={metrics.totalViews30d}
        totalContactClicks30d={metrics.totalContactClicks30d}
        expiringSoonCount={metrics.expiringSoonCount}
        expiringSoonDays={metrics.expiringSoonDays}
      />

      {/* 3) بطاقات إحصائيات طلبات الفنيين والعملاء والتقييمات */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
        <Link
          href="/service-requests?tab=new"
          className="group bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 flex items-center justify-between gap-3 hover:bg-elevated/40 hover:border-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-3">
            <div
              className={`size-10 rounded-xl border flex items-center justify-center shrink-0 ${
                metrics.newServiceRequests > 0
                  ? "bg-warning/15 text-warning border-warning/25"
                  : "bg-elevated text-muted-foreground border-border-strong"
              }`}
            >
              <ClipboardList className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-muted-foreground">طلبات الفنيين الجديدة</p>
              <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">{metrics.newServiceRequests}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
            <span>إدارة الطلبات</span>
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/users"
          className="group bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 flex items-center justify-between gap-3 hover:bg-elevated/40 hover:border-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-accent/15 text-accent border border-accent/25 flex items-center justify-center shrink-0">
              <UserCheck className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-muted-foreground">العملاء المسجلون</p>
              <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">{metrics.totalClients}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
            <span>إدارة العملاء</span>
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/reviews"
          className="group bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 flex items-center justify-between gap-3 hover:bg-elevated/40 hover:border-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-warning/15 text-warning border border-warning/25 flex items-center justify-center shrink-0">
              <Star className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-muted-foreground">التقييمات المنشورة</p>
              <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">{metrics.publishedReviews}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
            <span>إدارة التقييمات</span>
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* 3) شريط التوزيع البصري للاشتراكات (Chart Tokens: --chart-1 و --chart-2) */}
      <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 sm:size-5 text-chart-1 shrink-0" aria-hidden="true" />
            <h2 className="text-xs sm:text-sm md:text-base font-bold text-foreground">
              نسبة صحة الاشتراكات ونشاط الدليل
            </h2>
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-chart-label">
            إجمالي الصنايعية المعتمدين:{" "}
            <span dir="ltr" className="tabular-nums">
              {totalSubscribers}
            </span>{" "}
            صنايعي
          </span>
        </div>

        {/* شريط التقدم اللوني */}
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-valuenow={activePercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="نسبة الاشتراكات السارية"
            className="h-2.5 sm:h-3 w-full bg-elevated rounded-full overflow-hidden flex border border-border-strong"
          >
            <div
              style={{ width: `${activePercentage}%` }}
              className="bg-chart-2 transition-all duration-500 rounded-s-full"
              title={`النشطون: ${metrics.activeTechnicians} (${activePercentage}%)`}
            />
            <div
              style={{ width: `${100 - activePercentage}%` }}
              className="bg-chart-1 opacity-70 transition-all duration-500 rounded-e-full"
              title={`المنتهون: ${metrics.expiredSubscriptions} (${100 - activePercentage}%)`}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-chart-label font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="size-2 sm:size-2.5 rounded-full bg-chart-2 inline-block shrink-0" />
              <span>
                اشتراكات سارية بالدليل:{" "}
                <span dir="ltr" className="tabular-nums">
                  {metrics.activeTechnicians}
                </span>{" "}
                (
                <span dir="ltr" className="tabular-nums">
                  {activePercentage}%
                </span>
                )
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-2 sm:size-2.5 rounded-full bg-chart-1 opacity-70 inline-block shrink-0" />
              <span>
                اشتراكات منتهية أو متوقفة:{" "}
                <span dir="ltr" className="tabular-nums">
                  {metrics.expiredSubscriptions}
                </span>{" "}
                (
                <span dir="ltr" className="tabular-nums">
                  {100 - activePercentage}%
                </span>
                )
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
