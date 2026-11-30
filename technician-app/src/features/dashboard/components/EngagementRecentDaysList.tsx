import { Activity, ShieldCheck } from "lucide-react";
import { formatCairoDayLabel, formatMetricNumber } from "../analytics";
import type { DailyStatRow, EngagementSummary } from "../types";

export interface EngagementRecentDaysListProps {
  engagement: EngagementSummary;
}

function DayActivityRow({
  row,
  todayKey,
  yesterdayKey,
  isToday = false,
}: {
  row: DailyStatRow;
  todayKey: string;
  yesterdayKey: string;
  isToday?: boolean;
}) {
  const totalDay =
    row.views_count + row.call_clicks + row.whatsapp_clicks;
  const isEmpty = totalDay === 0;

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`size-2 rounded-full shrink-0 ${
            isEmpty ? "bg-border-strong" : "bg-action"
          }`}
          aria-hidden="true"
        />
        <span className="font-bold text-foreground">
          {formatCairoDayLabel(row.stat_date, todayKey, yesterdayKey)}
        </span>
      </div>

      {isEmpty ? (
        <span className="text-muted-foreground">
          {isToday
            ? "لم تُسجل زيارات أو نقرات حتى الآن"
            : "لا يوجد تفاعل مسجل"}
        </span>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          <span>
            مشاهدات:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-foreground">
              {formatMetricNumber(row.views_count)}
            </span>
          </span>
          <span>
            اتصال:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-accent-text">
              {formatMetricNumber(row.call_clicks)}
            </span>
          </span>
          <span>
            واتساب:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-chart-2">
              {formatMetricNumber(row.whatsapp_clicks)}
            </span>
          </span>
        </div>
      )}
    </li>
  );
}

export function EngagementRecentDaysList({
  engagement,
}: EngagementRecentDaysListProps) {
  const earlierActiveDays = engagement.dailySeries
    .slice(0, -2)
    .filter((d) => d.views_count + d.call_clicks + d.whatsapp_clicks > 0)
    .reverse()
    .slice(0, 6);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Activity className="size-4 text-accent-text shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>تفصيل الأيام الأخيرة</span>
      </div>

      <ul className="divide-y divide-border rounded-xl border border-border bg-elevated/50">
        <DayActivityRow
          row={engagement.today}
          todayKey={engagement.todayKey}
          yesterdayKey={engagement.yesterdayKey}
          isToday
        />
        <DayActivityRow
          row={engagement.yesterday}
          todayKey={engagement.todayKey}
          yesterdayKey={engagement.yesterdayKey}
        />
        {earlierActiveDays.map((day) => (
          <DayActivityRow
            key={day.stat_date}
            row={day}
            todayKey={engagement.todayKey}
            yesterdayKey={engagement.yesterdayKey}
          />
        ))}
      </ul>

      <p className="flex items-start gap-2 rounded-xl border border-border bg-elevated/40 px-3 py-2.5 text-xs text-muted-foreground leading-relaxed">
        <ShieldCheck
          className="size-4 shrink-0 mt-0.5 text-accent-text"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>
          تُحسب الإحصائيات بشكل مجمّع ومجهول الهوية بالكامل حفاظاً على الخصوصية، وقد تتجاوز نقرات التواصل عدد مشاهدات الصفحة أحياناً عند تواصل العملاء مباشرة من كروت البحث والدليل.
        </span>
      </p>
    </div>
  );
}
