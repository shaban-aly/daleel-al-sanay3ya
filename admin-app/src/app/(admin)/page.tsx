import * as React from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  Users,
  Receipt,
  Layers,
  MapPin,
  ArrowUpRight,
} from "lucide-react";
import { fetchOverviewMetrics } from "@/features/overview/queries";
import { OverviewCards } from "@/features/overview/components";

export const metadata = {
  title: "الرئيسية — لوحة الإدارة",
  description: "نظرة عامة على نشاط المنصة وطلبات التوثيق والاشتراكات",
};

/**
 * الصفحة الرئيسية للوحة الإدارة (Thin Page - Server Component)
 * جلب مقاييس المنصة عبر fetchOverviewMetrics وعرضها مع روابط الإجراءات السريعة
 */
export default async function AdminOverviewPage() {
  await connection();

  const metrics = await fetchOverviewMetrics();

  const quickActions = [
    {
      title: "مراجعة طلبات التوثيق",
      description: "فحص بطاقات الرقم القومي واعتماد الحسابات الجديدة",
      href: "/technicians",
      icon: Users,
    },
    {
      title: "مراجعة إيصالات السداد",
      description: "التحقق من تحويلات تجديد الاشتراك وتمديد الفترات",
      href: "/subscriptions",
      icon: Receipt,
    },
    {
      title: "إدارة المهن والتصنيفات",
      description: "إضافة وتعديل مهن الصنايعية وترتيب ظهورها",
      href: "/taxonomy",
      icon: Layers,
    },
    {
      title: "إدارة المناطق والمدن",
      description: "ضبط المناطق الجغرافية المتاحة لخدمات الصنايعية",
      href: "/taxonomy",
      icon: MapPin,
    },
  ];

  return (
    <div className="space-y-8">
      {/* الترويسة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            لوحة الإدارة والتحكم
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مرحباً بك في لوحة تحكم دليل الصنايعية — متابعة التوثيق، الاشتراكات، والنشاط العام
          </p>
        </div>
      </div>

      {/* بطاقات المؤشرات والـ KPIs الأربعة ونسبة النشاط */}
      <OverviewCards metrics={metrics} />

      {/* قسم الوصول السريع (Quick Actions) */}
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-sm sm:text-base md:text-lg font-bold text-foreground">
          إجراءات سريعة وإدارة المنصة
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                href={action.href}
                className="bg-card border border-border rounded-[var(--radius-card)] p-3.5 sm:p-4 flex flex-col justify-between hover:bg-elevated hover:border-border-strong transition-[background-color,border-color,box-shadow] group shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="space-y-2">
                  <div className="size-9 sm:size-10 rounded-lg sm:rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    <Icon className="size-4 sm:size-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-accent transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {action.description}
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-border flex items-center justify-between text-[11px] sm:text-xs font-semibold text-accent">
                  <span className="transition-colors group-hover:underline">الانتقال للقسم</span>
                  <ArrowUpRight className="size-3.5 sm:size-4 rtl:-scale-x-100 transition-transform duration-200 group-hover:translate-y-[-2px] rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
