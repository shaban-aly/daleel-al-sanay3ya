"use client";

import * as React from "react";
import {
  ShieldCheck,
  CalendarPlus,
  Power,
  Phone,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui";
import type { TechnicianListItem } from "../queries";

export interface TechniciansCardsProps {
  technicians: TechnicianListItem[];
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

function formatDaysRemaining(tech: TechnicianListItem) {
  if (!tech.subscription_ends_at) {
    return { label: "بدون اشتراك", isWarning: true };
  }

  const days = tech.days_remaining;
  if (days === null || days <= 0) {
    return { label: "منتهي الصلاحية", isWarning: true };
  }

  if (days <= 7) {
    return {
      label: (
        <span>
          متبقي <span dir="ltr" className="tabular-nums">{days}</span> يوم (أوشك)
        </span>
      ),
      isWarning: true,
    };
  }

  return {
    label: (
      <span>
        متبقي <span dir="ltr" className="tabular-nums">{days}</span> يوم
      </span>
    ),
    isWarning: false,
  };
}

export const TechniciansCards: React.FC<TechniciansCardsProps> = ({
  technicians,
  onOpenVerification,
  onOpenExtend,
  onToggleActive,
  isProcessing,
}) => {
  return (
    <div className="md:hidden space-y-3">
      {technicians.map((tech) => {
        const subStatus = formatDaysRemaining(tech);
        const whatsappNumber = tech.whatsapp.startsWith("20")
          ? tech.whatsapp
          : `20${tech.whatsapp.replace(/^[0+]/, "")}`;
        const whatsappUrl = `https://wa.me/${whatsappNumber}`;
        const isAdminManaged = tech.user_id === null;

        return (
          <div
            key={tech.id}
            className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="size-10 rounded-full bg-accent/15 text-accent font-bold flex items-center justify-center shrink-0 text-sm overflow-hidden border border-border">
                  {tech.full_avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tech.full_avatar_url}
                      alt={tech.full_name}
                      width={40}
                      height={40}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    tech.full_name.slice(0, 1)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="font-bold text-foreground text-sm">
                      {tech.full_name}
                    </h4>
                    {isAdminManaged && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-accent/15 text-accent border border-accent/20">
                        <Sparkles className="size-2.5 shrink-0" aria-hidden="true" />
                        <span>مُضاف من الإدارة</span>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground block mt-0.5">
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
                <Phone className="size-3 text-accent shrink-0" aria-hidden="true" />
                <span>{tech.phone}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-action hover:underline flex items-center gap-1 font-mono"
                dir="ltr"
              >
                <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
                <span>واتساب</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border">
              <button
                type="button"
                onClick={() => onOpenVerification(tech)}
                disabled={isProcessing}
                aria-label={`فحص ومعاينة بطاقة الصنايعي ${tech.full_name}`}
                className="min-h-11 py-2 px-2 rounded-lg bg-elevated hover:bg-popover border border-border text-accent text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <span>البطاقة</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenExtend(tech)}
                disabled={isProcessing}
                aria-label={`تمديد اشتراك الصنايعي ${tech.full_name}`}
                className="min-h-11 py-2 px-2 rounded-lg bg-elevated hover:bg-popover border border-border text-action text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <CalendarPlus className="size-3.5 shrink-0" aria-hidden="true" />
                <span>تمديد</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleActive(tech)}
                disabled={isProcessing}
                aria-label={
                  tech.is_active
                    ? `تعطيل حساب الصنايعي ${tech.full_name}`
                    : `تنشيط حساب الصنايعي ${tech.full_name}`
                }
                className={`min-h-11 py-2 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  tech.is_active
                    ? "bg-elevated hover:bg-popover border-border text-muted-foreground hover:text-danger"
                    : "bg-action/10 border-action/30 text-action"
                }`}
              >
                <Power className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{tech.is_active ? "تعطيل" : "تنشيط"}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
