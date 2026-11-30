"use client";

import { useMemo, useRef, useState } from "react";
import { Award, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import {
  formatCairoAxisDate,
  formatCairoDayLabel,
  formatMetricNumber,
} from "../analytics";
import type { DailyStatRow, EngagementSummary } from "../types";

export interface EngagementDailyChartProps {
  engagement: EngagementSummary;
}

type WindowSize = "14d" | "30d";

const SVG_W = 640;
const SVG_H = 196;
const PAD_TOP = 14;
const PAD_LEFT = 32;
const PLOT_H = SVG_H - PAD_TOP - 26;
const PLOT_W = SVG_W - PAD_LEFT - 10;

function getChannelPreference(calls: number, whatsapp: number): string {
  if (calls === 0 && whatsapp === 0) return "لا توجد نقرات تواصل بعد";
  if (whatsapp > calls) return "واتساب القناة الأكثر طلباً";
  if (calls > whatsapp) return "الاتصال الهاتفي الأكثر طلباً";
  return "توازن بين الاتصال والواتساب";
}

function getDefaultActiveDate(rows: DailyStatRow[]): string {
  const active = [...rows]
    .reverse()
    .find((r) => r.views_count + r.call_clicks + r.whatsapp_clicks > 0);
  return (active ?? rows[rows.length - 1])?.stat_date ?? "";
}

export function EngagementDailyChart({ engagement }: EngagementDailyChartProps) {
  const [windowSize, setWindowSize] = useState<WindowSize>("14d");

  const visibleRows = useMemo(
    () => (windowSize === "14d" ? engagement.dailySeries.slice(-14) : engagement.dailySeries),
    [engagement.dailySeries, windowSize]
  );

  const defaultDate = useMemo(() => getDefaultActiveDate(visibleRows), [visibleRows]);
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const dayRefs = useRef<Array<SVGGElement | null>>([]);

  const resolvedDate = visibleRows.some((r) => r.stat_date === selectedDate)
    ? selectedDate
    : defaultDate;

  const activeIndex = Math.max(
    0,
    visibleRows.findIndex((r) => r.stat_date === resolvedDate)
  );
  const activeDay: DailyStatRow =
    visibleRows[activeIndex] ?? visibleRows[visibleRows.length - 1] ?? engagement.today;

  const maxY = useMemo(() => {
    let peak = 4;
    for (const row of visibleRows) {
      peak = Math.max(peak, row.views_count, row.call_clicks + row.whatsapp_clicks);
    }
    return Math.ceil(peak / 2) * 2;
  }, [visibleRows]);

  const stepW = PLOT_W / Math.max(1, visibleRows.length);
  const barW = windowSize === "14d" ? 9 : 4.5;
  const barGap = windowSize === "14d" ? 3 : 1.5;
  const labelStride = windowSize === "14d" ? 2 : 5;
  const baselineY = PAD_TOP + PLOT_H;

  function handleWindowChange(nextWindow: WindowSize) {
    setWindowSize(nextWindow);
    const nextRows =
      nextWindow === "14d" ? engagement.dailySeries.slice(-14) : engagement.dailySeries;
    if (!nextRows.some((r) => r.stat_date === selectedDate)) {
      setSelectedDate(getDefaultActiveDate(nextRows));
    }
  }

  function stepDay(delta: -1 | 1, focusBar = false) {
    const nextIdx = Math.min(visibleRows.length - 1, Math.max(0, activeIndex + delta));
    const nextRow = visibleRows[nextIdx];
    if (!nextRow) return;
    setSelectedDate(nextRow.stat_date);
    if (focusBar) dayRefs.current[nextIdx]?.focus();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 text-start">
          <h2 className="text-base font-bold text-foreground">
            النشاط اليومي (المشاهدات وطلبات التواصل)
          </h2>
          <p className="text-xs text-muted-foreground">
            اضغط أو مرّر على أي يوم لعرض تفاصيله بدقة
          </p>
        </div>

        <div
          role="group"
          aria-label="نطاق الرسم البياني"
          className="inline-flex rounded-xl border border-border bg-elevated p-1 gap-1"
        >
          {([
            { id: "14d", label: "آخر 14 يوماً" },
            { id: "30d", label: "آخر 30 يوماً" },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={windowSize === opt.id}
              onClick={() => handleWindowChange(opt.id)}
              className={`min-h-11 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                windowSize === opt.id
                  ? "bg-accent text-on-accent"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs">
        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
        >
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-label="اليوم السابق"
              disabled={activeIndex <= 0}
              onClick={() => stepDay(-1)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-popover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <span className="font-bold text-foreground px-1">
              {formatCairoDayLabel(
                activeDay.stat_date,
                engagement.todayKey,
                engagement.yesterdayKey
              )}
            </span>
            <button
              type="button"
              aria-label="اليوم التالي"
              disabled={activeIndex >= visibleRows.length - 1}
              onClick={() => stepDay(1)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-popover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <span className="text-muted-foreground">
            مشاهدات:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-chart-1">
              {formatMetricNumber(activeDay.views_count)}
            </span>
          </span>
          <span className="text-muted-foreground">
            اتصال:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-chart-3">
              {formatMetricNumber(activeDay.call_clicks)}
            </span>
          </span>
          <span className="text-muted-foreground">
            واتساب:{" "}
            <span dir="ltr" className="tabular-nums font-bold text-chart-2">
              {formatMetricNumber(activeDay.whatsapp_clicks)}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {engagement.peakDay && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground">
              <Award className="size-3.5 text-warning-text shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>أعلى يوم:</span>
              <span className="font-bold">
                {formatCairoDayLabel(
                  engagement.peakDay.stat_date,
                  engagement.todayKey,
                  engagement.yesterdayKey
                )}
              </span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="size-3.5 text-accent-text shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{getChannelPreference(engagement.calls30d, engagement.whatsapp30d)}</span>
          </span>
        </div>
      </div>

      <div
        role="region"
        aria-label="رسم النشاط اليومي"
        className="rounded-xl border border-border bg-elevated/40 p-3"
      >
        <div className="overflow-x-auto pb-1">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className={`w-full h-auto overflow-visible ${
              windowSize === "14d" ? "min-w-[460px] sm:min-w-full" : "min-w-[780px] sm:min-w-full"
            }`}
            role="group"
            aria-label="أعمدة النشاط اليومي"
          >
            {[0, Math.round(maxY / 2), maxY].map((tick) => {
              const y = baselineY - (tick / maxY) * PLOT_H;
              return (
                <g key={tick}>
                  <line x1={PAD_LEFT} y1={y} x2={SVG_W - 10} y2={y} stroke="var(--border)" strokeDasharray={tick === 0 ? undefined : "3 3"} strokeWidth={1} />
                  <text x={PAD_LEFT - 6} y={y + 4} textAnchor="end" fill="var(--chart-label)" fontSize="10" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {tick}
                  </text>
                </g>
              );
            })}

            {visibleRows.map((row, idx) => {
              const cx = PAD_LEFT + idx * stepW + stepW / 2;
              const contacts = row.call_clicks + row.whatsapp_clicks;
              const viewH = (row.views_count / maxY) * PLOT_H;
              const callH = (row.call_clicks / maxY) * PLOT_H;
              const waH = (row.whatsapp_clicks / maxY) * PLOT_H;
              const isActive = row.stat_date === activeDay.stat_date;
              const viewX = cx - (barW * 2 + barGap) / 2;
              const contactX = viewX + barW + barGap;
              const showX = idx === 0 || idx === visibleRows.length - 1 || idx % labelStride === 0;

              return (
                <g
                  key={row.stat_date}
                  ref={(el) => {
                    dayRefs.current[idx] = el;
                  }}
                  role="button"
                  tabIndex={isActive ? 0 : -1}
                  aria-label={`${formatCairoDayLabel(row.stat_date, engagement.todayKey, engagement.yesterdayKey)}: ${row.views_count} مشاهدة، ${contacts} تواصل`}
                  onClick={() => setSelectedDate(row.stat_date)}
                  onMouseEnter={() => setSelectedDate(row.stat_date)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedDate(row.stat_date);
                    } else if (e.key === "ArrowRight") {
                      e.preventDefault();
                      stepDay(1, true);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      stepDay(-1, true);
                    }
                  }}
                  className="cursor-pointer focus:outline-none [&:focus-visible_.hit-area]:stroke-accent [&:focus-visible_.hit-area]:stroke-2"
                >
                  <rect
                    className="hit-area"
                    x={cx - stepW / 2 + 1}
                    y={PAD_TOP}
                    width={Math.max(8, stepW - 2)}
                    height={PLOT_H}
                    rx={4}
                    stroke="transparent"
                    fill={isActive ? "var(--accent)" : "transparent"}
                    fillOpacity={isActive ? 0.08 : 0}
                  />
                  {row.views_count > 0 && <rect x={viewX} y={baselineY - viewH} width={barW} height={Math.max(2, viewH)} rx={2} fill="var(--chart-1)" />}
                  {row.call_clicks > 0 && <rect x={contactX} y={baselineY - callH} width={barW} height={Math.max(2, callH)} rx={row.whatsapp_clicks === 0 ? 2 : 0} fill="var(--chart-3)" />}
                  {row.whatsapp_clicks > 0 && <rect x={contactX} y={baselineY - callH - waH} width={barW} height={Math.max(2, waH)} rx={2} fill="var(--chart-2)" />}
                  {showX && (
                    <text x={cx} y={SVG_H - 6} textAnchor="middle" fill={isActive ? "var(--foreground)" : "var(--chart-label)"} fontWeight={isActive ? 700 : 400} fontSize="10" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatCairoAxisDate(row.stat_date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-chart-1" aria-hidden="true" /><span>المشاهدات</span></span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-chart-3" aria-hidden="true" /><span>اتصال هاتفي</span></span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-chart-2" aria-hidden="true" /><span>واتساب</span></span>
        </div>
      </div>
    </div>
  );
}
