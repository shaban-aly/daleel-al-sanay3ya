import * as React from "react";
import { ShieldAlert, Receipt, Users, Clock, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "الرئيسية — لوحة الإدارة",
  description: "نظرة عامة على نشاط المنصة وطلبات التوثيق والاشتراكات",
};

interface MetricCardProps {
  title: string;
  value: string | number;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
  tagClass: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  description,
  href,
  icon: Icon,
  tag,
  tagClass,
}) => (
  <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-5 flex flex-col justify-between transition-shadow hover:shadow-md">
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="size-11 rounded-xl bg-elevated border border-border flex items-center justify-center shrink-0">
        <Icon className="size-5 text-accent" />
      </div>
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${tagClass}`}>
        {tag}
      </span>
    </div>

    <div className="space-y-1">
      <p className="text-sm font-semibold text-muted-foreground">{title}</p>
      <p className="text-3xl font-extrabold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground pt-1">{description}</p>
    </div>

    <div className="pt-4 mt-4 border-t border-border">
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
      >
        <span>عرض التفاصيل</span>
        <ArrowUpRight className="size-4 rtl:rotate-270" />
      </Link>
    </div>
  </div>
);

export default function AdminOverviewPage() {
  const stats = [
    {
      title: "طلبات التوثيق المعلقة",
      value: "0",
      description: "صنايعية بانتظار مراجعة بيانات البطاقة",
      href: "/technicians?tab=pending",
      icon: ShieldAlert,
      tag: "تتطلب إجراء",
      tagClass: "bg-warning text-on-warning",
    },
    {
      title: "إيصالات الاشتراكات المعلقة",
      value: "0",
      description: "إيصالات دفع مرفوعة بانتظار التحقق",
      href: "/subscriptions?tab=pending",
      icon: Receipt,
      tag: "تتطلب إجراء",
      tagClass: "bg-warning text-on-warning",
    },
    {
      title: "الصنايعية النشطون",
      value: "0",
      description: "حسابات موثقة باشتراك ساري معروضة في الدليل",
      href: "/technicians?tab=approved",
      icon: Users,
      tag: "نشط",
      tagClass: "bg-action text-on-action",
    },
    {
      title: "الاشتراكات المنتهية",
      value: "0",
      description: "حسابات متوقفة لانتهاء فترة الاشتراك",
      href: "/technicians?tab=expired",
      icon: Clock,
      tag: "منتهي",
      tagClass: "bg-elevated text-muted-foreground border border-border-strong",
    },
  ];

  return (
    <div className="space-y-8">
      {/* الترويسة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            لوحة التحكم — نظرة عامة
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مرحباً بك في لوحة إدارة منصة دليل الصنايعية
          </p>
        </div>
      </div>

      {/* شبكة بطاقات الأرقام السريعة */}
      <section aria-label="إحصائيات سريعة">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((stat) => (
            <MetricCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* بطاقة توجيهية تمهيداً لـ Phase 4 */}
      <div className="bg-elevated border border-border rounded-[var(--radius-card)] p-6 space-y-2">
        <h2 className="text-base font-bold text-foreground">
          جاهزية مسار المصادقة وحماية الجلسات
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          تم تفعيل طبقة الحماية الخادمة والمصادقة الصارمة لمشرفي النظام. سيتم ربط هذه البطاقات والإحصائيات الحية مع قاعدة البيانات في مرحلة (Phase 4: Overview).
        </p>
      </div>
    </div>
  );
}
