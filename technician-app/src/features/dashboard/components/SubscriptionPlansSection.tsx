"use client";

import { useState } from "react";
import { Check, Copy, CreditCard, Wallet } from "lucide-react";
import { Badge, Card, WhatsAppIcon } from "@/components/ui";
import {
  ADMIN_WHATSAPP_NUMBER,
  INSTAPAY_HANDLE,
  VODAFONE_CASH_NUMBER,
} from "@/lib/constants";
import { formatArabicFullDate, formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type {
  PlanCode,
  SubscriptionPlan,
  SubscriptionRequestItem,
} from "../types";
import { ReceiptUploadForm } from "./ReceiptUploadForm";

export interface SubscriptionPlansSectionProps {
  plans: SubscriptionPlan[];
  requests: SubscriptionRequestItem[];
  hasPendingRequest: boolean;
  technicianName: string;
}

const REQUEST_STATUS_LABEL: Record<SubscriptionRequestItem["status"], string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export function SubscriptionPlansSection({
  plans,
  requests,
  hasPendingRequest,
  technicianName,
}: SubscriptionPlansSectionProps) {
  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>(
    plans[0]?.code ?? "1m"
  );
  const [copiedField, setCopiedField] = useState<"vf" | "ip" | null>(null);

  const selectedPlan =
    plans.find((p) => p.code === selectedPlanCode) ?? plans[0] ?? null;

  const whatsappRenewalUrl = formatEgyptianWhatsAppUrl(
    ADMIN_WHATSAPP_NUMBER,
    selectedPlan
      ? `السلام عليكم، أنا الصنايعي ${technicianName} وأرغب في تجديد اشتراكي على باقة (${selectedPlan.name_ar} — ${selectedPlan.price_egp} ج.م).`
      : `السلام عليكم، أنا الصنايعي ${technicianName} وأرغب في تجديد اشتراكي.`
  );

  async function handleCopy(value: string, field: "vf" | "ip") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // تجاهل خطأ الحافظة بصمت
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-4 md:p-5 space-y-5">
        <div className="space-y-1 text-start">
          <h2 className="text-lg font-bold text-foreground">
            باقات تجديد الاشتراك
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            اختر الباقة المناسبة ثم حوّل المبلغ وارفع صورة الإيصال، أو تواصل مباشرة عبر واتساب الإدارة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {plans.map((plan) => {
            const isSelected = plan.code === selectedPlan?.code;
            return (
              <button
                key={plan.code}
                type="button"
                onClick={() => setSelectedPlanCode(plan.code)}
                className={`rounded-xl border p-3.5 text-start transition-colors cursor-pointer ${
                  isSelected
                    ? "border-accent bg-accent/10"
                    : "border-border bg-elevated hover:border-border-strong"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">
                    {plan.name_ar}
                  </span>
                  <span
                    dir="ltr"
                    className="rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-muted-foreground border border-border tabular-nums"
                  >
                    {plan.duration_days} يوم
                  </span>
                </div>
                <p className="mt-2 text-lg font-bold text-accent">
                  <span dir="ltr" className="tabular-nums">
                    {plan.price_egp}
                  </span>{" "}
                  <span className="text-xs font-semibold text-foreground">ج.م</span>
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-elevated p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Wallet className="size-4 text-accent shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>بيانات التحويل المالي</span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
            <div className="space-y-0.5 text-start">
              <p className="text-xs font-semibold text-muted-foreground">
                فودافون كاش
              </p>
              <p dir="ltr" className="text-sm font-bold text-foreground tabular-nums">
                {VODAFONE_CASH_NUMBER}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(VODAFONE_CASH_NUMBER, "vf")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer"
            >
              {copiedField === "vf" ? (
                <Check className="size-3.5 text-action" strokeWidth={2} />
              ) : (
                <Copy className="size-3.5" strokeWidth={2} />
              )}
              <span>{copiedField === "vf" ? "تم النسخ" : "نسخ"}</span>
            </button>
          </div>

          {INSTAPAY_HANDLE && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
              <div className="space-y-0.5 text-start min-w-0">
                <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>إنستاباي</span>
                </p>
                <p dir="ltr" className="text-sm font-bold text-foreground truncate tabular-nums">
                  {INSTAPAY_HANDLE}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(INSTAPAY_HANDLE, "ip")}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 text-xs font-semibold text-foreground hover:bg-popover cursor-pointer"
              >
                {copiedField === "ip" ? (
                  <Check className="size-3.5 text-action" strokeWidth={2} />
                ) : (
                  <Copy className="size-3.5" strokeWidth={2} />
                )}
                <span>{copiedField === "ip" ? "تم النسخ" : "نسخ"}</span>
              </button>
            </div>
          )}

          {whatsappRenewalUrl && (
            <a
              href={whatsappRenewalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-2 text-sm font-semibold text-on-action transition-opacity hover:opacity-90"
            >
              <WhatsAppIcon className="size-4" />
              <span>تجديد أو استفسار عبر واتساب الإدارة</span>
            </a>
          )}
        </div>

        <ReceiptUploadForm
          plans={plans}
          selectedPlanCode={selectedPlan?.code ?? "1m"}
          onPlanChange={setSelectedPlanCode}
          hasPendingRequest={hasPendingRequest}
        />
      </Card>

      <Card className="p-4 md:p-5 space-y-3">
        <h3 className="text-base font-bold text-foreground">
          سجل طلبات التجديد الأخيرة
        </h3>

        {requests.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3">
            لا توجد طلبات تجديد مرسلة حتى الآن.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {requests.map((req) => (
              <li
                key={req.id}
                className="rounded-xl border border-border bg-elevated p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <span>
                      {req.requested_days ? (
                        <>
                          باقة{" "}
                          <span dir="ltr" className="tabular-nums">
                            {req.requested_days}
                          </span>{" "}
                          يوم
                        </>
                      ) : (
                        "طلب تجديد"
                      )}
                    </span>
                    {req.expected_amount_egp && (
                      <span dir="ltr" className="text-muted-foreground tabular-nums">
                        ({req.expected_amount_egp} ج.م)
                      </span>
                    )}
                  </div>
                  <Badge variant={req.status}>
                    {REQUEST_STATUS_LABEL[req.status]}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground">
                  تاريخ الإرسال:{" "}
                  <span dir="ltr" className="tabular-nums">
                    {formatArabicFullDate(req.created_at)}
                  </span>
                </p>

                {req.admin_note && (
                  <p className="text-xs text-foreground rounded-lg bg-card px-2.5 py-1.5 border border-border">
                    ملاحظة الإدارة: {req.admin_note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
