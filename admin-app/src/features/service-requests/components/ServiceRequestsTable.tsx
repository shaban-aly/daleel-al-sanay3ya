"use client";

import * as React from "react";
import { AlertCircle, Eye, MessageCircle, Phone } from "lucide-react";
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
import { ServiceRequestMobileCard } from "./ServiceRequestMobileCard";

export interface ServiceRequestsTableProps {
  requests: ServiceRequestItem[];
  onViewRequest: (request: ServiceRequestItem) => void;
}

export const ServiceRequestsTable: React.FC<ServiceRequestsTableProps> = ({
  requests,
  onViewRequest,
}) => {
  if (requests.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا توجد طلبات في هذه القائمة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على طلبات فنيين مطابقة للتبويب أو كلمة البحث الحالية.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">
                المرجع والعميل
              </th>
              <th scope="col" className="py-3 px-4">
                التخصص والمنطقة
              </th>
              <th scope="col" className="py-3 px-4">
                الموعد المفضل
              </th>
              <th scope="col" className="py-3 px-4">
                الحالة
              </th>
              <th scope="col" className="py-3 px-4">
                التاريخ
              </th>
              <th scope="col" className="py-3 px-4 text-end">
                الإجراءات
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {requests.map((req) => {
              const statusMeta = REQUEST_STATUS_META[req.status];
              const specialty = getRequestSpecialtyDisplay(req);
              const telUrl = formatTelUrl(req.client_phone);
              const whatsappUrl = formatEgyptianWhatsAppUrl(
                req.client_phone,
                buildClientRequestWhatsAppMessage(req)
              );

              return (
                <tr
                  key={req.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <span
                      dir="ltr"
                      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold font-mono tabular-nums bg-elevated text-foreground border border-border-strong mb-1"
                    >
                      {req.reference_code}
                    </span>
                    <div className="font-bold text-foreground">
                      {req.client_name}
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs text-muted-foreground tabular-nums font-mono mt-0.5 w-fit"
                    >
                      {req.client_phone}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-elevated text-foreground border border-border-strong">
                        {specialty.label}
                      </span>
                      {specialty.isCustom && (
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold bg-warning/15 text-foreground border border-warning/30">
                          تخصص مخصص
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {req.area_name ?? "منطقة غير محددة"}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-xs font-semibold text-foreground whitespace-nowrap">
                    {PREFERRED_TIME_LABELS[req.preferred_time] ?? req.preferred_time}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
                        statusMeta.badgeClass
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                    <span dir="ltr" className="tabular-nums font-mono">
                      {formatRequestDate(req.created_at)}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {telUrl && (
                        <a
                          href={telUrl}
                          title="اتصال مباشر"
                          aria-label={`اتصال بـ ${req.client_name}`}
                          className="min-h-11 px-3 inline-flex items-center justify-center rounded-lg bg-elevated text-foreground border border-border-strong hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Phone className="size-4 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                      {whatsappUrl && (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="واتساب"
                          aria-label={`تواصل عبر واتساب مع ${req.client_name}`}
                          className="min-h-11 px-3 inline-flex items-center justify-center rounded-lg bg-action text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <MessageCircle
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewRequest(req)}
                        aria-label={`عرض وإدارة طلب ${req.client_name}`}
                        className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>إدارة</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {requests.map((req) => (
          <ServiceRequestMobileCard
            key={req.id}
            request={req}
            onViewRequest={onViewRequest}
          />
        ))}
      </div>
    </div>
  );
};
