import type {
  DailyStatRow,
  EngagementPeakDay,
  EngagementPeriodCounts,
  EngagementSummary,
} from "./types";

const CAIRO_TZ = "Africa/Cairo";

const CAIRO_DATE_KEY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: CAIRO_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  numberingSystem: "latn",
});

const CAIRO_TIME_FMT = new Intl.DateTimeFormat("ar-EG", {
  timeZone: CAIRO_TZ,
  hour: "numeric",
  minute: "2-digit",
  numberingSystem: "latn",
});

const CAIRO_SHORT_DATE_FMT = new Intl.DateTimeFormat("ar-EG", {
  timeZone: CAIRO_TZ,
  day: "numeric",
  month: "short",
  numberingSystem: "latn",
});

const CAIRO_WEEKDAY_FMT = new Intl.DateTimeFormat("ar-EG", {
  timeZone: CAIRO_TZ,
  weekday: "short",
  numberingSystem: "latn",
});

const CAIRO_AXIS_DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: CAIRO_TZ,
  day: "numeric",
  month: "numeric",
  numberingSystem: "latn",
});

const METRIC_NUMBER_FMT = new Intl.NumberFormat("en-US", {
  numberingSystem: "latn",
});

/**
 * استخراج تاريخ القاهرة بصيغة YYYY-MM-DD قبل عدد محدد من الأيام
 */
export function getCairoDateDaysAgo(
  daysAgo: number,
  now: Date = new Date()
): string {
  const cairoToday = CAIRO_DATE_KEY_FMT.format(now);

  const [y, m, d] = cairoToday.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() - daysAgo);
  return utc.toISOString().slice(0, 10);
}

function parseCairoStatDate(dateKey: string): Date | null {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const [y, m, d] = parts;
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function pickLatestTimestamp(
  current: string | null,
  candidate: string | null
): string | null {
  if (!candidate) return current;
  const candidateMs = Date.parse(candidate);
  if (!Number.isFinite(candidateMs)) return current;
  if (!current) return candidate;
  const currentMs = Date.parse(current);
  if (!Number.isFinite(currentMs)) return candidate;
  return candidateMs > currentMs ? candidate : current;
}

function sumPeriodCounts(rows: DailyStatRow[]): EngagementPeriodCounts {
  return rows.reduce<EngagementPeriodCounts>(
    (acc, row) => {
      acc.views += row.views_count;
      acc.calls += row.call_clicks;
      acc.whatsapp += row.whatsapp_clicks;
      acc.contacts += row.call_clicks + row.whatsapp_clicks;
      return acc;
    },
    { views: 0, calls: 0, whatsapp: 0, contacts: 0 }
  );
}

/**
 * بناء السلسلة الزمنية الكاملة لآخر 30 يوماً بتوقيت القاهرة مع ملء الأيام الخالية بالأصفار
 */
export function buildEngagementSummary(
  rawRows: Partial<DailyStatRow>[],
  now: Date = new Date()
): EngagementSummary {
  const rowMap = new Map<string, DailyStatRow>();

  for (const row of rawRows) {
    if (!row.stat_date) continue;
    rowMap.set(row.stat_date, {
      stat_date: row.stat_date,
      views_count: Number(row.views_count ?? 0),
      call_clicks: Number(row.call_clicks ?? 0),
      whatsapp_clicks: Number(row.whatsapp_clicks ?? 0),
      last_view_at: typeof row.last_view_at === "string" ? row.last_view_at : null,
      last_call_at: typeof row.last_call_at === "string" ? row.last_call_at : null,
      last_whatsapp_at:
        typeof row.last_whatsapp_at === "string" ? row.last_whatsapp_at : null,
    });
  }

  const dailySeries: DailyStatRow[] = [];
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const dateKey = getCairoDateDaysAgo(daysAgo, now);
    const existing = rowMap.get(dateKey);
    dailySeries.push(
      existing ?? {
        stat_date: dateKey,
        views_count: 0,
        call_clicks: 0,
        whatsapp_clicks: 0,
        last_view_at: null,
        last_call_at: null,
        last_whatsapp_at: null,
      }
    );
  }

  let views30d = 0;
  let calls30d = 0;
  let whatsapp30d = 0;
  let lastViewAt: string | null = null;
  let lastCallAt: string | null = null;
  let lastWhatsappAt: string | null = null;
  let peakDay: EngagementPeakDay | null = null;
  let bestScore = 0;

  for (const day of dailySeries) {
    views30d += day.views_count;
    calls30d += day.call_clicks;
    whatsapp30d += day.whatsapp_clicks;
    lastViewAt = pickLatestTimestamp(lastViewAt, day.last_view_at);
    lastCallAt = pickLatestTimestamp(lastCallAt, day.last_call_at);
    lastWhatsappAt = pickLatestTimestamp(lastWhatsappAt, day.last_whatsapp_at);

    const contacts = day.call_clicks + day.whatsapp_clicks;
    const score = day.views_count + contacts;
    if (
      score > 0 &&
      (score > bestScore ||
        (score === bestScore && peakDay && contacts >= peakDay.contacts))
    ) {
      bestScore = score;
      peakDay = {
        stat_date: day.stat_date,
        views: day.views_count,
        contacts,
      };
    }
  }

  const contactClicks30d = calls30d + whatsapp30d;

  const today = dailySeries[29];
  const yesterday = dailySeries[28];
  const todayKey = today.stat_date;
  const yesterdayKey = yesterday.stat_date;
  const last7d = sumPeriodCounts(dailySeries.slice(23, 30));
  const prev7d = sumPeriodCounts(dailySeries.slice(16, 23));

  return {
    views30d,
    calls30d,
    whatsapp30d,
    contactClicks30d,
    todayKey,
    yesterdayKey,
    dailySeries,
    today,
    yesterday,
    last7d,
    prev7d,
    peakDay,
    lastViewAt,
    lastCallAt,
    lastWhatsappAt,
    showFullAnalytics: contactClicks30d >= 1 || views30d >= 5,
  };
}

/**
 * تنسيق آخر توقيت تفاعل بتوقيت القاهرة (اليوم، أمس، أو التاريخ المختصر مع الساعة)
 */
export function formatCairoTimestamp(isoStr: string | null): string {
  if (!isoStr) return "لم يُسجل بعد";
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return "لم يُسجل بعد";

  const dateKey = CAIRO_DATE_KEY_FMT.format(date);
  const timeStr = CAIRO_TIME_FMT.format(date);

  const todayKey = getCairoDateDaysAgo(0);
  const yesterdayKey = getCairoDateDaysAgo(1);

  if (dateKey === todayKey) return `اليوم، ${timeStr}`;
  if (dateKey === yesterdayKey) return `أمس، ${timeStr}`;

  const shortDate = CAIRO_SHORT_DATE_FMT.format(date);

  return `${shortDate}، ${timeStr}`;
}

/**
 * تنسيق تاريخ يوم الإحصائية للعرض العربي (مثال: اليوم / أمس / 14 نوفمبر)
 */
export function formatCairoDayLabel(
  dateKey: string,
  todayKey?: string,
  yesterdayKey?: string
): string {
  const parsed = parseCairoStatDate(dateKey);
  if (!parsed) return dateKey;

  const shortDate = CAIRO_SHORT_DATE_FMT.format(parsed);

  const resolvedTodayKey = todayKey ?? getCairoDateDaysAgo(0);
  const resolvedYesterdayKey = yesterdayKey ?? getCairoDateDaysAgo(1);

  if (dateKey === resolvedTodayKey) return `اليوم (${shortDate})`;
  if (dateKey === resolvedYesterdayKey) return `أمس (${shortDate})`;

  const weekday = CAIRO_WEEKDAY_FMT.format(parsed);

  return `${weekday}، ${shortDate}`;
}

/**
 * تنسيق مختصر لمحور الرسم البياني (يوم/شهر بأرقام غربية)
 */
export function formatCairoAxisDate(dateKey: string): string {
  const parsed = parseCairoStatDate(dateKey);
  if (!parsed) return dateKey;

  return CAIRO_AXIS_DATE_FMT.format(parsed);
}

/**
 * تنسيق الأرقام الإنجليزية مع الفواصل عند الحاجة
 */
export function formatMetricNumber(value: number): string {
  return METRIC_NUMBER_FMT.format(value);
}
