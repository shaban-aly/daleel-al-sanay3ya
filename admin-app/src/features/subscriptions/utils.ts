export const SUBSCRIPTION_OVERRIDE_OPTIONS: ReadonlyArray<{
  days: number;
  label: string;
}> = [
  { days: 30, label: "شهر" },
  { days: 90, label: "3 أشهر" },
  { days: 180, label: "6 أشهر" },
  { days: 365, label: "سنة" },
];

const PLAN_LABELS: Record<string, string> = {
  "1m": "باقة شهر واحد",
  "3m": "باقة 3 أشهر",
  "6m": "باقة 6 أشهر",
  "1y": "باقة سنة كاملة",
};

/**
 * إرجاع الاسم العربي للباقة المطلوبة مع بديل واضح للطلبات القديمة
 */
export function getSubscriptionPlanLabel(
  planCode: string | null | undefined,
  requestedDays?: number | null
): string {
  if (planCode && PLAN_LABELS[planCode]) {
    return PLAN_LABELS[planCode];
  }
  if (typeof requestedDays === "number" && requestedDays > 0) {
    return `باقة (${requestedDays} يوم)`;
  }
  return "باقة قياسية (30 يوم)";
}
