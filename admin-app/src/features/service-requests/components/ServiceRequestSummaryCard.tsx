"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpLeft, MessageCircle, Phone } from "lucide-react";
import {
  cn,
  formatEgyptianWhatsAppUrl,
  formatTelUrl,
} from "@/lib/utils";
import type { ServiceRequestItem } from "../types";
import {
  buildClientRequestWhatsAppMessage,
  formatRequestDate,
  getRequestSpecialtyDisplay,
  PREFERRED_TIME_LABELS,
  REQUEST_STATUS_META,
} from "./request-config";

export interface ServiceRequestSummaryCardProps {
  request: ServiceRequestItem;
}

export const ServiceRequestSummaryCard: React.FC<
  ServiceRequestSummaryCardProps
> = ({ request }) => {
  const statusMeta = REQUEST_STATUS_META[request.status];
  const specialty = getRequestSpecialtyDisplay(request);
  const telUrl = formatTelUrl(request.client_phone);
  const whatsappUrl = formatEgyptianWhatsAppUrl(
    request.client_phone,
    buildClientRequestWhatsAppMessage(request)
  );

  return (
    <div className="bg-elevated border border-border-strong rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0 space-y-1">
          <span
            dir="ltr"
            className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold font-mono tabular-nums bg-card text-foreground border border-border"
          >
            {request.reference_code}
          </span>
          <h3 className="text-base font-bold text-foreground">
            {request.client_name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-card text-foreground border border-border">
              {specialty.label}
            </span>
            {specialty.isCustom && (
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold bg-warning/15 text-foreground border border-warning/30">
                تخصص مخصص
              </span>
            )}
            {request.area_name && (
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-card text-muted-foreground border border-border">
                {request.area_name}
              </span>
            )}
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
            statusMeta.badgeClass
          )}
        >
          {statusMeta.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
        <span>
          الهاتف:{" "}
          <span
            dir="ltr"
            className="font-mono font-bold text-foreground tabular-nums"
          >
            {request.client_phone}
          </span>
        </span>
        <span>
          الموعد المفضل:{" "}
          <span className="font-bold text-foreground">
            {PREFERRED_TIME_LABELS[request.preferred_time] ??
              request.preferred_time}
          </span>
        </span>
        <span>
          تاريخ الطلب:{" "}
          <span dir="ltr" className="font-mono tabular-nums text-foreground">
            {formatRequestDate(request.created_at)}
          </span>
        </span>
        <span>
          آخر تحديث:{" "}
          <span dir="ltr" className="font-mono tabular-nums text-foreground">
            {formatRequestDate(request.updated_at)}
          </span>
        </span>
        {request.reviewed_at && (
          <span>
            تاريخ المراجعة:{" "}
            <span dir="ltr" className="font-mono tabular-nums text-foreground">
              {formatRequestDate(request.reviewed_at)}
            </span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        {telUrl && (
          <a
            href={telUrl}
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            <span>اتصال بالعميل</span>
          </a>
        )}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-action text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>تواصل عبر واتساب</span>
          </a>
        )}
      </div>

      {request.category_id ? (
        <Link
          href={`/technicians?tab=approved&category=${request.category_id}${
            request.area_id ? `&area=${request.area_id}` : ""
          }`}
          className="min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-card border border-border text-foreground hover:bg-popover hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span>عرض الصنايعية المطابقين</span>
          <ArrowUpLeft className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      ) : request.custom_category ? (
        <Link
          href="/taxonomy?modal=add"
          className="min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-card border border-border text-foreground hover:bg-popover hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span>إضافة كمهنة جديدة</span>
          <ArrowUpLeft className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
};
