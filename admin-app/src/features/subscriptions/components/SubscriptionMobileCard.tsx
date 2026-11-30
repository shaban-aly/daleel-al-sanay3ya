"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  AlertCircle,
  Calendar,
  Phone,
  MessageCircle,
} from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import type { SubscriptionRequestItem } from "../types";
import { getSubscriptionPlanLabel } from "../utils";

export interface SubscriptionMobileCardProps {
  request: SubscriptionRequestItem;
  formattedDate: string;
  onViewReceipt: (request: SubscriptionRequestItem) => void;
}

export const SubscriptionMobileCard: React.FC<SubscriptionMobileCardProps> = ({
  request: req,
  formattedDate,
  onViewReceipt,
}) => {
  const telUrl = formatTelUrl(req.technician_phone);
  const whatsappUrl = formatEgyptianWhatsAppUrl(
    req.technician_whatsapp ?? req.technician_phone
  );

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="size-10 border border-border shrink-0">
            {req.full_avatar_url && (
              <AvatarImage
                src={req.full_avatar_url}
                alt={req.technician_name}
              />
            )}
            <AvatarFallback className="bg-accent/15 text-accent">
              {req.technician_name.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link
              href={`/technicians?modal=edit&id=${req.technician_id}`}
              className="font-bold text-foreground hover:text-accent hover:underline truncate block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
            >
              {req.technician_name}
            </Link>
            <div className="text-xs text-muted-foreground truncate">
              {req.category_name} — {req.area_name}
            </div>
          </div>
        </div>
        {req.status === "pending" && (
          <Badge variant="pending">قيد المراجعة</Badge>
        )}
        {req.status === "approved" && (
          <Badge variant="approved">تم القبول</Badge>
        )}
        {req.status === "rejected" && (
          <Badge variant="rejected">مرفوض</Badge>
        )}
      </div>

      {/* تاريخ الرفع */}
      <div className="text-xs text-muted-foreground flex items-center justify-between pt-2 border-t border-border gap-2 flex-wrap">
        <span className="font-semibold">تاريخ الرفع:</span>
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
          <span dir="ltr" className="tabular-nums font-mono text-foreground">
            {formattedDate}
          </span>
        </span>
      </div>

      {/* أزرار الاتصال والواتساب بمساحة لمس 44px */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {telUrl ? (
          <a
            href={telUrl}
            className="min-h-11 px-3 py-2 rounded-xl bg-elevated border border-border text-foreground hover:bg-popover transition-colors inline-flex items-center justify-center gap-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
            <span dir="ltr" className="tabular-nums font-mono">
              {req.technician_phone}
            </span>
          </a>
        ) : (
          <div className="min-h-11 px-3 py-2 rounded-xl bg-elevated border border-border text-foreground inline-flex items-center justify-center text-xs font-mono">
            <span dir="ltr" className="tabular-nums">
              {req.technician_phone}
            </span>
          </div>
        )}

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-11 px-3 py-2 rounded-xl bg-action text-on-action hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>واتساب الصنايعي</span>
          </a>
        )}
      </div>

      {/* الباقة والمبلغ */}
      <div className="text-xs flex items-center justify-between bg-elevated px-3 py-2 rounded-lg border border-border">
        <span className="font-semibold text-foreground">
          {getSubscriptionPlanLabel(req.plan_code, req.requested_days)}
        </span>
        {req.expected_amount_egp !== null && (
          <span className="font-bold text-foreground">
            <span dir="ltr" className="tabular-nums font-mono">
              {req.expected_amount_egp.toLocaleString("en-US")}
            </span>{" "}
            ج.م
          </span>
        )}
      </div>

      {req.note && (
        <div className="text-xs bg-elevated p-2.5 rounded-lg text-foreground border border-border-strong">
          <span className="font-semibold text-muted-foreground">
            ملاحظة الصنايعي:{" "}
          </span>
          {req.note}
        </div>
      )}

      {req.admin_note && (
        <div className="text-xs bg-danger/10 p-2.5 rounded-lg text-foreground border border-danger/30 flex items-start gap-1.5">
          <AlertCircle
            className="size-3.5 text-danger shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold">ملاحظة الإدارة: </span>
            {req.admin_note}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onViewReceipt(req)}
        className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Eye className="size-4" aria-hidden="true" />
        <span>معاينة الإيصال واتخاذ القرار</span>
      </button>
    </div>
  );
};
