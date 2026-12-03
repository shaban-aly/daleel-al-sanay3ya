"use client";

import * as React from "react";
import Link from "next/link";
import { UserPlus, ArrowUpRight } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback, Badge } from "@/components/ui";
import type { OverviewRecentTechnician } from "../types";

export interface OverviewRecentTechniciansCardProps {
  technicians: OverviewRecentTechnician[];
}

export const OverviewRecentTechniciansCard: React.FC<
  OverviewRecentTechniciansCardProps
> = ({ technicians }) => {
  return (
    <div className="h-full flex flex-col justify-between bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-4 sm:p-5">
      <div className="space-y-3">
        {/* الترويسة */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-accent/15 text-accent border border-accent/25 flex items-center justify-center shrink-0">
              <UserPlus className="size-4" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground truncate">
                أحدث الصنايعية المسجلين
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-elevated text-muted-foreground border border-border shrink-0">
                <span>آخر</span>
                <span dir="ltr" className="tabular-nums">
                  3
                </span>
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

        {/* قائمة أحدث الصنايعية */}
        {technicians.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-elevated/40 px-4 py-8 text-center text-xs text-muted-foreground">
            لا يوجد صنايعية مسجلون حالياً
          </div>
        ) : (
          <div className="space-y-2">
            {technicians.map((tech) => (
              <Link
                key={tech.id}
                href={`/technicians?modal=${
                  tech.verificationStatus === "pending" ? "verify" : "engagement"
                }&id=${tech.id}`}
                className="min-h-14 rounded-xl border border-border bg-elevated/60 hover:bg-elevated hover:border-border-strong px-3 py-2 flex items-center justify-between gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Avatar className="size-9 border border-border shrink-0">
                    {tech.fullAvatarUrl ? (
                      <AvatarImage
                        src={tech.fullAvatarUrl}
                        alt={tech.fullName}
                      />
                    ) : null}
                    <AvatarFallback className="bg-accent/15 text-accent text-xs font-bold">
                      {tech.fullName.trim().charAt(0) || "ص"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1 text-start">
                    <p className="text-sm font-bold text-foreground truncate">
                      {tech.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {tech.categoryName} • {tech.areaName}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <Badge variant={tech.verificationStatus}>
                    {tech.verificationStatus === "approved"
                      ? "حساب معتمد"
                      : undefined}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
