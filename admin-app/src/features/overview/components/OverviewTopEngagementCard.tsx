"use client";

import * as React from "react";
import Link from "next/link";
import { TrendingUp, PhoneCall, Eye, ArrowUpRight } from "lucide-react";
import type { OverviewTopEngagedTechnician } from "../types";

export interface OverviewTopEngagementCardProps {
  technicians: OverviewTopEngagedTechnician[];
}

export const OverviewTopEngagementCard: React.FC<
  OverviewTopEngagementCardProps
> = ({ technicians }) => {
  return (
    <div className="h-full flex flex-col justify-between bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5">
      <div className="space-y-3">
        {/* الترويسة */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-chart-1/15 text-chart-1 border border-chart-1/25 flex items-center justify-center shrink-0">
              <TrendingUp className="size-4" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground">
                الأعلى زيارة وتواصلاً
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-elevated text-chart-label border border-border shrink-0">
                <span>آخر</span>
                <span dir="ltr" className="tabular-nums">
                  30
                </span>
                <span>يوم</span>
              </span>
            </div>
          </div>

          <Link
            href="/technicians"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>عرض الكل</span>
            <ArrowUpRight
              className="size-3.5 rtl:-scale-x-100"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* قائمة الأعلى تفاعلاً */}
        {technicians.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-elevated/40 px-4 py-8 text-center text-xs text-muted-foreground">
            لا توجد زيارات أو نقرات تواصل خلال آخر{" "}
            <span dir="ltr" className="tabular-nums">
              30
            </span>{" "}
            يوماً
          </div>
        ) : (
          <div className="space-y-2">
            {technicians.map((tech, index) => (
              <Link
                key={tech.id}
                href={`/technicians?modal=engagement&id=${tech.id}`}
                className="min-h-14 rounded-xl border border-border bg-elevated/60 hover:bg-elevated hover:border-border-strong px-3 py-2 flex items-center justify-between gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="size-6 rounded-full bg-card border border-border-strong flex items-center justify-center shrink-0 text-xs font-bold text-foreground">
                    <span dir="ltr" className="tabular-nums">
                      {index + 1}
                    </span>
                  </span>

                  <div className="min-w-0 flex-1 text-start">
                    <p className="text-sm font-bold text-foreground truncate">
                      {tech.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {tech.categoryName} • {tech.areaName}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-3 text-xs font-bold">
                  <span
                    title="نقرات التواصل"
                    className="inline-flex items-center gap-1 text-chart-2"
                  >
                    <PhoneCall className="size-3.5 shrink-0" aria-hidden="true" />
                    <span dir="ltr" className="tabular-nums">
                      {tech.contactClicks30d.toLocaleString("en-US")}
                    </span>
                  </span>

                  <span
                    title="مشاهدات الملف"
                    className="inline-flex items-center gap-1 text-chart-1"
                  >
                    <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                    <span dir="ltr" className="tabular-nums">
                      {tech.views30d.toLocaleString("en-US")}
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
