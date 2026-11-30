"use client";

import * as React from "react";
import Link from "next/link";
import {
  UserPlus,
  Users,
  Receipt,
  Layers,
  MessageSquare,
  ClipboardList,
  Star,
  UserCheck,
  ArrowUpRight,
} from "lucide-react";
import type { OverviewMetrics } from "../types";

export interface OverviewQuickLinksProps {
  metrics: OverviewMetrics;
}

export const OverviewQuickLinks: React.FC<OverviewQuickLinksProps> = ({
  metrics,
}) => {
  const quickLinks = [
    {
      label: "إضافة صنايعي",
      href: "/technicians?modal=add",
      icon: UserPlus,
    },
    {
      label: "الصنايعية والتوثيق",
      href: "/technicians",
      icon: Users,
      badge: metrics.pendingVerifications,
    },
    {
      label: "الاشتراكات والإيصالات",
      href: "/subscriptions",
      icon: Receipt,
      badge: metrics.pendingReceipts,
    },
    {
      label: "المهن والمناطق",
      href: "/taxonomy",
      icon: Layers,
    },
    {
      label: "رسائل التواصل",
      href: "/messages",
      icon: MessageSquare,
      badge: metrics.newMessages,
    },
    {
      label: "طلبات الفنيين",
      href: "/service-requests",
      icon: ClipboardList,
      badge: metrics.newServiceRequests,
    },
    {
      label: "التقييمات",
      href: "/reviews",
      icon: Star,
    },
    {
      label: "العملاء",
      href: "/users",
      icon: UserCheck,
    },
  ];

  return (
    <section aria-label="إجراءات واختصارات سريعة" className="space-y-3">
      <h2 className="text-sm sm:text-base font-bold text-foreground">
        إجراءات واختصارات سريعة
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className="group min-h-11 rounded-xl border border-border bg-card px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-elevated hover:border-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="size-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                  {item.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold bg-warning text-on-warning">
                    <span dir="ltr" className="tabular-nums">
                      {item.badge}
                    </span>
                  </span>
                )}
                <ArrowUpRight
                  className="size-4 text-accent rtl:-scale-x-100 transition-transform duration-200 motion-reduce:transform-none group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
