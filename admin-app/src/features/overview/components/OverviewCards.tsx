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
} from "lucide-react";
import type { OverviewMetrics } from "../types";

export interface OverviewCardsProps {
  metrics: OverviewMetrics;
}

export const OverviewCards: React.FC<OverviewCardsProps> = ({ metrics }) => {
  const cards = [
    {
      title: "طلبات التوثيق المعلقة",
      value: metrics.pendingVerifications,
      description: "صنايعية بانتظار مراجعة بيانات البطاقة",
      href: "/technicians",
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
      href: "/subscriptions",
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
      description: "حسابات موثقة باشتراك سارٍ معروضة بالدليل",
      href: "/technicians",
      icon: Users,
      tag: "نشط",
      tagClass: "bg-action text-on-action",
      iconBoxClass: "bg-action/15 text-action border-action/25",
    },
    {
      title: "الاشتراكات المنتهية",
      value: metrics.expiredSubscriptions,
      description: "حسابات متوقفة لانتهاء فترة الاشتراك",
      href: "/technicians",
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
    <div className="space-y-6">
      {/* 1) شبكة البطاقات الأربع */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-5 flex flex-col justify-between transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div
                  className={`size-11 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBoxClass}`}
                >
                  <Icon className="size-5" />
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${card.tagClass}`}
                >
                  {card.tag}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold text-muted-foreground">
                  {card.title}
                </p>
                <p className="text-3xl font-extrabold text-foreground">
                  {card.value}
                </p>
                <p className="text-xs text-muted-foreground pt-1">
                  {card.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-border">
                <Link
                  href={card.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  <span>عرض التفاصيل</span>
                  <ArrowUpRight className="size-4 rtl:rotate-270" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2) شريط التوزيع البصري للاشتراكات (Chart Tokens: --chart-1 و --chart-2) */}
      <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-5 text-chart-1" />
            <h2 className="text-sm md:text-base font-bold text-foreground">
              نسبة صحة الاشتراكات ونشاط الدليل
            </h2>
          </div>
          <span className="text-xs font-bold text-chart-label">
            إجمالي الصنايعية الموثقين: {totalSubscribers} صنايعي
          </span>
        </div>

        {/* شريط التقدم اللوني */}
        <div className="space-y-2">
          <div className="h-3 w-full bg-elevated rounded-full overflow-hidden flex border border-border-strong">
            <div
              style={{ width: `${activePercentage}%` }}
              className="bg-chart-2 transition-all duration-500 rounded-r-full"
              title={`النشطون: ${metrics.activeTechnicians} (${activePercentage}%)`}
            />
            <div
              style={{ width: `${100 - activePercentage}%` }}
              className="bg-chart-1 opacity-70 transition-all duration-500 rounded-l-full"
              title={`المنتهون: ${metrics.expiredSubscriptions} (${100 - activePercentage}%)`}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-chart-label font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-chart-2 inline-block shrink-0" />
              <span>اشتراكات سارية بالدليل: {metrics.activeTechnicians} ({activePercentage}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-chart-1 opacity-70 inline-block shrink-0" />
              <span>اشتراكات منتهية أو متوقفة: {metrics.expiredSubscriptions} ({100 - activePercentage}%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
