import {
  Clock,
  Eye,
  MousePointerClick,
  PhoneCall,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Card, WhatsAppIcon } from "@/components/ui";
import { formatCairoTimestamp, formatMetricNumber } from "../analytics";
import type { EngagementSummary } from "../types";

export interface EngagementKpiStripProps {
  engagement: EngagementSummary;
}

interface DeltaDisplay {
  tone: "positive" | "negative" | "neutral";
  valueText: string;
  labelText: string;
}

function getWeeklyDelta(current7d: number, prev7d: number): DeltaDisplay {
  if (prev7d === 0 && current7d === 0) {
    return { tone: "neutral", valueText: "0", labelText: "لا نشاط آخر 7 أيام" };
  }
  if (prev7d === 0 && current7d > 0) {
    return {
      tone: "positive",
      valueText: `+${formatMetricNumber(current7d)}`,
      labelText: "جديد آخر 7 أيام",
    };
  }
  const pct = Math.round(((current7d - prev7d) / prev7d) * 100);
  if (pct > 0) {
    return {
      tone: "positive",
      valueText: `+${pct}%`,
      labelText: "عن الأسبوع السابق",
    };
  }
  if (pct < 0) {
    return {
      tone: "negative",
      valueText: `${pct}%`,
      labelText: "عن الأسبوع السابق",
    };
  }
  return {
    tone: "neutral",
    valueText: "0%",
    labelText: "مطابق للأسبوع السابق",
  };
}

function DeltaPill({ delta }: { delta: DeltaDisplay }) {
  const toneClass =
    delta.tone === "positive"
      ? "bg-action/15 text-action-text"
      : delta.tone === "negative"
      ? "bg-danger/10 text-danger-text"
      : "bg-elevated text-muted-foreground border border-border";

  return (
    <span
      className={`inline-flex flex-wrap max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold leading-tight ${toneClass}`}
    >
      {delta.tone === "positive" && (
        <TrendingUp className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      {delta.tone === "negative" && (
        <TrendingDown className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      <span dir="ltr" className="tabular-nums font-bold">
        {delta.valueText}
      </span>
      <span>{delta.labelText}</span>
    </span>
  );
}

export function EngagementKpiStrip({ engagement }: EngagementKpiStripProps) {
  const viewsDelta = getWeeklyDelta(
    engagement.last7d.views,
    engagement.prev7d.views
  );
  const callsDelta = getWeeklyDelta(
    engagement.last7d.calls,
    engagement.prev7d.calls
  );
  const whatsappDelta = getWeeklyDelta(
    engagement.last7d.whatsapp,
    engagement.prev7d.whatsapp
  );
  const contactsDelta = getWeeklyDelta(
    engagement.last7d.contacts,
    engagement.prev7d.contacts
  );

  const hasDirectClicksOnly =
    engagement.contactClicks30d > engagement.views30d ||
    (engagement.views30d === 0 && engagement.contactClicks30d > 0);
  const conversionRate =
    engagement.views30d > 0
      ? Math.round((engagement.contactClicks30d / engagement.views30d) * 100)
      : 0;

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      <Card className="min-w-0 p-4 space-y-2.5 text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            إجمالي المشاهدات
          </span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1 shrink-0">
            <Eye className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        </div>

        <p
          dir="ltr"
          className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums text-end"
        >
          {formatMetricNumber(engagement.views30d)}
        </p>

        <div className="space-y-1.5">
          <DeltaPill delta={viewsDelta} />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
            <Clock className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="min-w-0 truncate">{formatCairoTimestamp(engagement.lastViewAt)}</span>
          </p>
        </div>
      </Card>

      <Card className="min-w-0 p-4 space-y-2.5 text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            محاولات الاتصال
          </span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent-text shrink-0">
            <PhoneCall className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        </div>

        <p
          dir="ltr"
          className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums text-end"
        >
          {formatMetricNumber(engagement.calls30d)}
        </p>

        <div className="space-y-1.5">
          <DeltaPill delta={callsDelta} />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
            <Clock className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="min-w-0 truncate">{formatCairoTimestamp(engagement.lastCallAt)}</span>
          </p>
        </div>
      </Card>

      <Card className="min-w-0 p-4 space-y-2.5 text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            محاولات الواتساب
          </span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-chart-2/15 text-chart-2 shrink-0">
            <WhatsAppIcon className="size-4" />
          </span>
        </div>

        <p
          dir="ltr"
          className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums text-end"
        >
          {formatMetricNumber(engagement.whatsapp30d)}
        </p>

        <div className="space-y-1.5">
          <DeltaPill delta={whatsappDelta} />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
            <Clock className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="min-w-0 truncate">
              {formatCairoTimestamp(engagement.lastWhatsappAt)}
            </span>
          </p>
        </div>
      </Card>

      <Card className="min-w-0 p-4 space-y-2.5 text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            إجمالي طلبات التواصل
          </span>
          <span className="flex size-8 items-center justify-center rounded-lg bg-action/15 text-action-text shrink-0">
            <MousePointerClick className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        </div>

        <p
          dir="ltr"
          className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums text-end"
        >
          {formatMetricNumber(engagement.contactClicks30d)}
        </p>

        <div className="space-y-1.5">
          <DeltaPill delta={contactsDelta} />
          <p className="text-xs font-semibold text-muted-foreground">
            {hasDirectClicksOnly ? (
              "تشمل نقرات مباشرة"
            ) : engagement.views30d > 0 ? (
              <>
                معدل التواصل{" "}
                <span dir="ltr" className="tabular-nums text-foreground font-bold">
                  {conversionRate}%
                </span>
              </>
            ) : (
              "بانتظار أول تفاعل"
            )}
          </p>
        </div>
      </Card>
    </div>
  );
}
