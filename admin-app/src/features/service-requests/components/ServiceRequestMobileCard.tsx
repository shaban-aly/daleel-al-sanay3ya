"use client";

import * as React from "react";
import { Calendar, Eye, MapPin, MessageCircle, Phone } from "lucide-react";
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

export interface ServiceRequestMobileCardProps {
  request: ServiceRequestItem;
  onViewRequest: (request: ServiceRequestItem) => void;
}

export const ServiceRequestMobileCard: React.FC<
  ServiceRequestMobileCardProps
> = ({ request, onViewRequest }) => {
  const statusMeta = REQUEST_STATUS_META[request.status];
  const specialty = getRequestSpecialtyDisplay(request);
  const telUrl = formatTelUrl(request.client_phone);
  const whatsappUrl = formatEgyptianWhatsAppUrl(
    request.client_phone,
    buildClientRequestWhatsAppMessage(request)
  );

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <span
            dir="ltr"
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums bg-elevated text-foreground border border-border-strong"
          >
            {request.reference_code}
          </span>
          <div className="font-bold text-foreground truncate">
            {request.client_name}
          </div>
          <div
            dir="ltr"
            className="text-xs text-muted-foreground tabular-nums font-mono w-fit"
          >
            {request.client_phone}
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold shrink-0",
            statusMeta.badgeClass
          )}
        >
          {statusMeta.label}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold bg-elevated text-foreground border border-border-strong">
          {specialty.label}
        </span>
        {specialty.isCustom && (
          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold bg-warning/15 text-foreground border border-warning/30">
            تخصص مخصص
          </span>
        )}
        {request.area_name && (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span>{request.area_name}</span>
          </span>
        )}
      </div>

      {request.description?.trim() && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {request.description}
        </p>
      )}

      <div className="text-xs text-muted-foreground flex items-center justify-between pt-2 border-t border-border gap-2 flex-wrap">
        <span>
          الموعد: {PREFERRED_TIME_LABELS[request.preferred_time] ?? request.preferred_time}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="size-3 shrink-0" aria-hidden="true" />
          <span dir="ltr" className="tabular-nums font-mono">
            {formatRequestDate(request.created_at)}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {telUrl && (
          <a
            href={telUrl}
            aria-label={`اتصال بـ ${request.client_name}`}
            className="min-h-11 min-w-11 px-3 inline-flex items-center justify-center rounded-xl bg-elevated text-foreground border border-border-strong hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Phone className="size-4 shrink-0" aria-hidden="true" />
          </a>
        )}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`واتساب ${request.client_name}`}
            className="min-h-11 min-w-11 px-3 inline-flex items-center justify-center rounded-xl bg-action text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
          </a>
        )}
        <button
          type="button"
          onClick={() => onViewRequest(request)}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Eye className="size-4 shrink-0" aria-hidden="true" />
          <span>عرض وإدارة</span>
        </button>
      </div>
    </div>
  );
};
