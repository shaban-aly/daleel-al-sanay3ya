import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Wallet } from "lucide-react";
import { formatMetricNumber } from "@/lib/utils";
import type { PublicSubscriptionPlan } from "../types";

interface LandingPlansSectionProps {
  plans: PublicSubscriptionPlan[];
  startingPrice?: number;
}

/**
 * قسم الباقات والأسعار مع توضيح أن الدفع يبدأ فقط بعد اعتماد الإدارة
 */
export function LandingPlansSection({
  plans,
  startingPrice,
}: LandingPlansSectionProps) {
  const positivePrices = plans
    .map((plan) => plan.price_egp)
    .filter((price) => Number.isFinite(price) && price > 0);
  const resolvedStartingPrice =
    startingPrice ?? (positivePrices.length > 0 ? Math.min(...positivePrices) : 500);

  const baseDailyRate = plans.reduce((maxRate, plan) => {
    if (plan.duration_days <= 0) return maxRate;
    return Math.max(maxRate, plan.price_egp / plan.duration_days);
  }, 0);

  return (
    <section
      id="plans"
      aria-labelledby="plans-heading"
      className="scroll-mt-20 w-full bg-background py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="space-y-1.5 text-start">
          <h2
            id="plans-heading"
            className="text-xl sm:text-2xl font-bold text-foreground"
          >
            باقات الاشتراك والأسعار
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            اختر المدة المناسبة لظهورك في الدليل — الدفع متاح فقط بعد اعتماد حسابك من الإدارة.
          </p>
        </div>

        <div className="rounded-card border border-accent/30 bg-accent/10 p-4 sm:p-5 space-y-2.5 text-start">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold text-on-accent">
            <ShieldCheck className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>خطوة بخطوة — بدون دفع مسبق</span>
          </span>
          <p className="text-sm sm:text-base font-bold text-foreground leading-relaxed">
            لا توجد أي رسوم عند إنشاء الحساب؛ تبدأ باقات الظهور في الدليل من{" "}
            <span dir="ltr" className="tabular-nums text-accent-text">
              {formatMetricNumber(resolvedStartingPrice)}
            </span>{" "}
            ج.م بعد مراجعة وجه البطاقة واعتماد الإدارة.
          </p>
        </div>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-semibold text-muted-foreground text-start">
          <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
          <span>
            ظهور كامل في دليل السويس • مكالمات وواتساب مباشرة • عمولة{" "}
            <span dir="ltr" className="tabular-nums text-foreground">
              0%
            </span>{" "}
            على شغلك
          </span>
        </p>

        {plans.length === 0 ? (
          <div className="rounded-card border border-border bg-card p-5 text-start space-y-2">
            <p className="text-sm font-bold text-foreground">
              باقات الاشتراك غير متاحة للعرض حالياً
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              يمكنك تسجيل حسابك ومراجعة وجه البطاقة مجاناً الآن، واختيار الباقة المناسبة وتفعيل اشتراكك من داخل لوحة التحكم بعد الاعتماد.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
            {plans.map((plan) => {
              const isPopular = plan.code === "6m";
              const isBestValue = plan.code === "1y";
              const dailyRate =
                plan.duration_days > 0 ? plan.price_egp / plan.duration_days : 0;
              const monthlyEquivalent = Math.round(dailyRate * 30);
              const savingsPct =
                baseDailyRate > 0 && dailyRate > 0
                  ? Math.round(((baseDailyRate - dailyRate) / baseDailyRate) * 100)
                  : 0;

              return (
                <article
                  key={plan.code}
                  className={`flex flex-col justify-between rounded-card p-4 sm:p-5 space-y-4 text-start ${isPopular
                      ? "border-2 border-accent bg-elevated shadow-card"
                      : "border border-border bg-card"
                    }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        {isPopular && (
                          <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-on-accent">
                            الأكثر توفيراً وانتشاراً
                          </span>
                        )}
                        {isBestValue && (
                          <span className="inline-flex items-center rounded-full bg-action/15 px-2.5 py-0.5 text-xs font-bold text-action-text">
                            أفضل سعر شهري
                          </span>
                        )}
                        <h3 className="text-base font-bold text-foreground">
                          {plan.name_ar}
                        </h3>
                      </div>

                      <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                        <span dir="ltr" className="tabular-nums">
                          {formatMetricNumber(plan.duration_days)}
                        </span>{" "}
                        يوم
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span
                        dir="ltr"
                        className="text-2xl sm:text-3xl font-bold text-accent-text tabular-nums"
                      >
                        {formatMetricNumber(plan.price_egp)}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-foreground">
                        ج.م
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">
                      ما يعادل{" "}
                      <span dir="ltr" className="tabular-nums font-bold text-foreground">
                        {formatMetricNumber(
                          plan.duration_days <= 31
                            ? Math.round(dailyRate)
                            : monthlyEquivalent
                        )}
                      </span>{" "}
                      {plan.duration_days <= 31 ? "ج.م / يوم" : "ج.م / شهر"}
                    </span>
                    {savingsPct >= 5 && (
                      <span className="rounded-full bg-action/15 px-2.5 py-0.5 text-xs font-bold text-action-text">
                        وفر{" "}
                        <span dir="ltr" className="tabular-nums">
                          {formatMetricNumber(savingsPct)}%
                        </span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
          <p className="flex items-start sm:items-center gap-2 text-xs sm:text-sm text-muted-foreground text-start">
            <Wallet className="size-4 shrink-0 text-accent-text mt-0.5 sm:mt-0" strokeWidth={2} aria-hidden="true" />
            <span>
              تفعيل الاشتراك والتجديد متاحان من لوحة التحكم عبر «فودافون كاش» أو «إنستاباي» برفع صورة الإيصال بعد الاعتماد.
            </span>
          </p>

          <Link
            href="/login?tab=signup"
            className="inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm sm:text-base font-bold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>سجّل حسابك مجاناً الآن</span>
            <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
