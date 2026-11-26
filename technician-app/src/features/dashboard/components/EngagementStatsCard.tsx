import { Eye, PhoneCall, Sparkles } from "lucide-react";
import { Card, WhatsAppIcon } from "@/components/ui";
import type { EngagementSummary } from "../types";

export interface EngagementStatsCardProps {
  engagement: EngagementSummary;
}

export function EngagementStatsCard({ engagement }: EngagementStatsCardProps) {
  const showMetrics = engagement.total30d >= 5;

  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="space-y-1 text-start">
        <h2 className="text-lg font-bold text-foreground">
          إحصائيات التفاعل (آخر 30 يوماً)
        </h2>
        <p className="text-xs text-muted-foreground">
          متابعة زيارات صفحتك ونقرات الاتصال والواتساب من العملاء
        </p>
      </div>

      {showMetrics ? (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-border bg-elevated p-3 text-center space-y-1.5">
            <div className="mx-auto flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Eye className="size-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <p
              dir="ltr"
              className="text-xl font-bold text-foreground tabular-nums"
            >
              {engagement.views30d}
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              مشاهدة الصفحة
            </p>
          </div>

          <div className="rounded-xl border border-border bg-elevated p-3 text-center space-y-1.5">
            <div className="mx-auto flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <PhoneCall className="size-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <p
              dir="ltr"
              className="text-xl font-bold text-foreground tabular-nums"
            >
              {engagement.calls30d}
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              نقرة اتصال
            </p>
          </div>

          <div className="rounded-xl border border-border bg-elevated p-3 text-center space-y-1.5">
            <div className="mx-auto flex size-8 items-center justify-center rounded-lg bg-action/15 text-action">
              <WhatsAppIcon className="size-4" />
            </div>
            <p
              dir="ltr"
              className="text-xl font-bold text-foreground tabular-nums"
            >
              {engagement.whatsapp30d}
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              نقرة واتساب
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-accent/25 bg-accent/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Sparkles className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
            <span>ملفك في بدايته — نصائح سريعة لزيادة طلبات العملاء</span>
          </div>
          <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed list-disc ps-5">
            <li>أضف صورة شخصية واضحة ومهنية من تبويب «تعديل بياناتي».</li>
            <li>اكتب نبذة مختصرة توضح خبرتك وأنواع الأعطال التي تنفذها.</li>
            <li>شارك رابط صفحتك مع عملائك السابقين لزيادة التقييمات والثقة.</li>
          </ul>
        </div>
      )}
    </Card>
  );
}
