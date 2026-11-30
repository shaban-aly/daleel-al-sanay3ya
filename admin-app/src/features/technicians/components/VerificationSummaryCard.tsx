"use client";

import * as React from "react";
import { Badge } from "@/components/ui";
import {
  BadgeCheck,
  Calendar,
  MessageSquare,
  Phone,
  Star,
} from "lucide-react";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import type { TechnicianListItem } from "../types";
import { formatCairoDateTime } from "../utils";

export interface VerificationSummaryCardProps {
  technician: TechnicianListItem;
  onToggleVerified: (tech: TechnicianListItem) => Promise<void>;
  isProcessing: boolean;
}

export const VerificationSummaryCard: React.FC<VerificationSummaryCardProps> = ({
  technician,
  onToggleVerified,
  isProcessing,
}) => {
  const isAdminManaged = technician.user_id === null;
  const telUrl = formatTelUrl(technician.phone);
  const whatsappUrl = formatEgyptianWhatsAppUrl(technician.whatsapp);

  return (
    <div className="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div>
        <span className="text-muted-foreground block mb-0.5">الاسم والمهنة:</span>
        <div className="font-bold text-sm text-foreground flex items-center gap-2 flex-wrap">
          <span>{technician.full_name}</span>
          <span className="text-xs font-normal text-muted-foreground">
            ({technician.category_name} — {technician.area_name})
          </span>
        </div>
        {technician.reviews_count > 0 && technician.avg_rating > 0 && (
          <div className="flex items-center gap-1 mt-1.5">
            <Star className="size-3.5 text-warning fill-warning shrink-0" aria-hidden="true" />
            <span dir="ltr" className="tabular-nums font-bold text-foreground">
              {technician.avg_rating.toFixed(1)}
            </span>
            <span dir="ltr" className="tabular-nums text-muted-foreground">
              ({technician.reviews_count})
            </span>
          </div>
        )}
      </div>

      <div>
        <span className="text-muted-foreground block mb-0.5">الحالة ونوع الحساب:</span>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={technician.verification_status}>
            {technician.verification_status === "approved" ? "حساب معتمد" : undefined}
          </Badge>
          {technician.is_verified && (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold bg-accent text-on-accent">
              <BadgeCheck className="size-3 shrink-0" aria-hidden="true" />
              <span>موثق</span>
            </span>
          )}
          {isAdminManaged && (
            <span className="bg-accent/15 text-accent border border-accent/20 px-2 py-0.5 rounded-full text-[11px] font-bold">
              مُضاف من الإدارة
            </span>
          )}
          {!technician.is_active && (
            <span className="bg-elevated text-muted-foreground border border-border-strong px-2 py-0.5 rounded-full text-[11px] font-bold">
              حساب معطل
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onToggleVerified(technician)}
          disabled={isProcessing}
          className={`mt-2 min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            technician.is_verified
              ? "bg-elevated border-border text-foreground hover:border-danger"
              : "bg-accent/15 border-accent/40 text-foreground hover:bg-accent/25"
          }`}
        >
          <BadgeCheck
            className={`size-3.5 shrink-0 ${technician.is_verified ? "text-muted-foreground" : "text-accent"}`}
            aria-hidden="true"
          />
          <span>
            {technician.is_verified ? "إزالة شارة موثق" : "منح شارة موثق يدوياً"}
          </span>
        </button>
      </div>

      <div>
        <span className="text-muted-foreground block mb-0.5">رقم الهاتف:</span>
        {telUrl ? (
          <a
            href={telUrl}
            className="font-mono tabular-nums text-foreground font-medium flex items-center gap-1 hover:text-accent"
            dir="ltr"
          >
            <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>{technician.phone}</span>
          </a>
        ) : (
          <span
            className="font-mono tabular-nums text-muted-foreground font-medium flex items-center gap-1"
            dir="ltr"
          >
            <Phone className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{technician.phone || "غير متوفر"}</span>
          </span>
        )}
      </div>

      <div>
        <span className="text-muted-foreground block mb-0.5">رقم الواتساب:</span>
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono tabular-nums text-foreground font-medium flex items-center gap-1 underline decoration-action hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded w-fit"
            dir="ltr"
          >
            <MessageSquare className="size-3.5 text-action shrink-0" aria-hidden="true" />
            <span>{technician.whatsapp}</span>
          </a>
        ) : (
          <span
            className="font-mono tabular-nums text-muted-foreground font-medium flex items-center gap-1"
            dir="ltr"
          >
            <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{technician.whatsapp || "غير متوفر"}</span>
          </span>
        )}
      </div>

      <div>
        <span className="text-muted-foreground block mb-0.5">تاريخ التسجيل:</span>
        <div className="flex items-center gap-1 text-foreground font-medium">
          <Calendar className="size-3.5 text-accent shrink-0" aria-hidden="true" />
          <span dir="ltr" className="tabular-nums font-mono">
            {formatCairoDateTime(technician.created_at)}
          </span>
        </div>
      </div>

      {technician.last_expiry_reminder_at && (
        <div>
          <span className="text-muted-foreground block mb-0.5">آخر تذكير للاشتراك:</span>
          <span dir="ltr" className="tabular-nums font-mono text-foreground font-medium">
            {formatCairoDateTime(technician.last_expiry_reminder_at)}
          </span>
        </div>
      )}
    </div>
  );
};
