"use client";

import Link from "next/link";
import { CheckCircle2, LayoutGrid, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { ServiceRequestWhatsAppSummary } from "../types";

interface RequestSuccessCardProps {
  summary: ServiceRequestWhatsAppSummary;
  onReset: () => void;
  adminWhatsapp?: string;
}

function buildWhatsAppConfirmationMessage(
  summary: ServiceRequestWhatsAppSummary
): string {
  const lines = [
    "السلام عليكم، أرسلت طلب فني عبر دليل الصنايعية وأرغب في التأكيد السريع:",
    `رقم الطلب: ${summary.referenceCode}`,
    `الاسم: ${summary.clientName}`,
    `الموبايل: ${summary.clientPhone}`,
    `التخصص: ${summary.categoryLabel}`,
    `المنطقة: ${summary.areaLabel}`,
    `الوقت المفضل: ${summary.preferredTimeLabel}`,
  ];

  if (summary.description && summary.description.trim().length > 0) {
    const trimmed = summary.description.trim();
    const safeDesc =
      trimmed.length > 220 ? `${trimmed.slice(0, 220)}...` : trimmed;
    lines.push(`التفاصيل: ${safeDesc}`);
  }

  return lines.join("\n");
}

export function RequestSuccessCard({
  summary,
  onReset,
  adminWhatsapp,
}: RequestSuccessCardProps) {
  const whatsappUrl = formatEgyptianWhatsAppUrl(
    adminWhatsapp?.trim() || ADMIN_WHATSAPP_NUMBER,
    buildWhatsAppConfirmationMessage(summary)
  );

  return (
    <section
      role="status"
      aria-live="polite"
      className="rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 shadow-[var(--card-shadow)] text-center space-y-6"
    >
      <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-action/15 text-action">
        <CheckCircle2 className="size-9" strokeWidth={2} aria-hidden="true" />
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        <h2 className="text-lg sm:text-xl font-bold text-foreground">
          تم تسجيل طلبك بنجاح
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          احتفظ بالرقم المرجعي لمتابعة الطلب. سيعمل فريق المنصة على مساعدتك في
          الوصول لفني متاح في منطقتك في أقرب وقت.
        </p>
      </div>

      <div className="mx-auto max-w-sm rounded-xl border border-border-strong bg-elevated px-4 py-3 space-y-1">
        <span className="block text-xs font-semibold text-muted-foreground">
          الرقم المرجعي للطلب
        </span>
        <span
          dir="ltr"
          className="block font-mono text-lg font-bold tracking-wide text-foreground tabular-nums select-all"
        >
          {summary.referenceCode}
        </span>
      </div>

      <dl className="mx-auto max-w-md rounded-xl border border-border bg-elevated/60 p-4 text-start text-xs sm:text-sm space-y-2">
        <div className="flex items-center justify-between gap-3">
          <dt className="font-semibold text-muted-foreground">التخصص:</dt>
          <dd className="font-bold text-foreground">{summary.categoryLabel}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="font-semibold text-muted-foreground">المنطقة:</dt>
          <dd className="font-bold text-foreground">{summary.areaLabel}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="font-semibold text-muted-foreground">الوقت المفضل:</dt>
          <dd className="font-bold text-foreground">
            {summary.preferredTimeLabel}
          </dd>
        </div>
      </dl>

      <div className="max-w-md mx-auto space-y-3 pt-1">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-action px-5 py-3 text-sm sm:text-base font-bold text-on-action transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] shadow-xs"
        >
          <WhatsAppIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>لتأكيد أسرع، ابعت الطلب على واتساب</span>
        </a>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onReset}
            className="w-full text-sm"
            icon={<RotateCcw className="size-4" strokeWidth={2} />}
          >
            إرسال طلب آخر
          </Button>

          <Link
            href="/categories"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-popover"
          >
            <LayoutGrid className="size-4" strokeWidth={2} aria-hidden="true" />
            <span>تصفح التخصصات</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
