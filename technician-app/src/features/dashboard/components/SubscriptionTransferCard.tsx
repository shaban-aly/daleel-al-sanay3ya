"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, CreditCard, Wallet } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui";
import {
  ADMIN_PHONE_NUMBER,
  ADMIN_WHATSAPP_NUMBER,
  INSTAPAY_HANDLE,
  VODAFONE_CASH_NUMBER,
} from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import { formatMetricNumber } from "../analytics";
import type { SubscriptionPlan } from "../types";

export interface SubscriptionTransferCardProps {
  selectedPlan: SubscriptionPlan | null;
  technicianName: string;
  vodafoneCashNumber?: string;
  instapayHandle?: string;
  adminWhatsapp?: string;
  adminPhone?: string;
}

export function SubscriptionTransferCard({
  selectedPlan,
  technicianName,
  vodafoneCashNumber = VODAFONE_CASH_NUMBER,
  instapayHandle = INSTAPAY_HANDLE,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
  adminPhone: _adminPhone = ADMIN_PHONE_NUMBER,
}: SubscriptionTransferCardProps) {
  void _adminPhone;
  const [copiedField, setCopiedField] = useState<"vf" | "ip" | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const whatsappRenewalUrl = formatEgyptianWhatsAppUrl(
    adminWhatsapp,
    selectedPlan
      ? `السلام عليكم، أنا الصنايعي ${technicianName} وأرغب في تجديد اشتراكي على باقة (${selectedPlan.name_ar} — ${selectedPlan.price_egp} ج.م).`
      : `السلام عليكم، أنا الصنايعي ${technicianName} وأرغب في تجديد اشتراكي.`
  );

  async function handleCopy(value: string, field: "vf" | "ip") {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopyError("تعذر النسخ تلقائياً. يمكنك تحديد الرقم ونسخه يدوياً.");
    }
  }

  return (
    <div className="rounded-xl border border-border bg-elevated p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Wallet className="size-4 text-accent-text shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>بيانات التحويل المالي</span>
      </div>

      {selectedPlan && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-start">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-accent-text">المطلوب تحويله الآن</p>
            <p className="text-xs font-semibold text-foreground">
              {selectedPlan.name_ar} —{" "}
              <span dir="ltr" className="tabular-nums font-bold">
                {selectedPlan.duration_days}
              </span>{" "}
              يوم
            </p>
          </div>
          <p className="text-base font-bold text-foreground">
            <span dir="ltr" className="tabular-nums text-accent-text">
              {formatMetricNumber(selectedPlan.price_egp)}
            </span>{" "}
            <span className="text-xs font-semibold">ج.م</span>
          </p>
        </div>
      )}

      <div className={`grid grid-cols-1 ${instapayHandle ? "sm:grid-cols-2" : ""} gap-3`}>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
          <div className="space-y-0.5 text-start min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">فودافون كاش</p>
            <p dir="ltr" className="text-sm font-bold text-foreground tabular-nums truncate">
              {vodafoneCashNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(vodafoneCashNumber, "vf")}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {copiedField === "vf" ? (
              <Check className="size-3.5 text-action-text" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{copiedField === "vf" ? "تم النسخ" : "نسخ"}</span>
          </button>
        </div>

        {instapayHandle && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
            <div className="space-y-0.5 text-start min-w-0">
              <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>إنستاباي</span>
              </p>
              <p dir="ltr" className="text-sm font-bold text-foreground truncate tabular-nums">
                {instapayHandle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(instapayHandle, "ip")}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              {copiedField === "ip" ? (
                <Check className="size-3.5 text-action-text" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" strokeWidth={2} aria-hidden="true" />
              )}
              <span>{copiedField === "ip" ? "تم النسخ" : "نسخ"}</span>
            </button>
          </div>
        )}
      </div>

      <span className="sr-only" aria-live="polite">
        {copiedField ? "تم نسخ بيانات التحويل إلى الحافظة" : ""}
      </span>

      {copyError && (
        <p role="alert" className="text-xs font-semibold text-danger-text text-start">
          {copyError}
        </p>
      )}

      {whatsappRenewalUrl && (
        <a
          href={whatsappRenewalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-2 text-sm font-semibold text-on-action transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <WhatsAppIcon className="size-4" />
          <span>تجديد أو استفسار عبر واتساب الإدارة</span>
        </a>
      )}
    </div>
  );
}
