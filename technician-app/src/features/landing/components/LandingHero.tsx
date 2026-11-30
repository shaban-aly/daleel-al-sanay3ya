import { ArrowUpRight, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { formatMetricNumber } from "@/lib/utils";
import { HeroSessionActions } from "./HeroSessionActions";

interface LandingHeroProps {
  clientAppUrl: string;
}

/**
 * القسم الافتتاحي للصفحة التعريفية لبوابة الصنايعية
 */
export function LandingHero({ clientAppUrl }: LandingHeroProps) {
  return (
    <section aria-labelledby="hero-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs sm:text-sm">
        <span className="text-muted-foreground font-medium">
          بتدور على سباك أو كهربائي في السويس؟
        </span>
        <a
          href={clientAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 sm:min-h-0 items-center gap-1 font-bold text-accent-text hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-lg"
        >
          <span>ارجع لتصفح الدليل العام (بدون تسجيل)</span>
          <ArrowUpRight className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>

      <div className="rounded-card border border-border bg-card p-5 sm:p-8 lg:p-10 shadow-card space-y-5 text-start">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs sm:text-sm font-bold text-accent-text">
          <MapPin className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>محافظة السويس • التسجيل ومراجعة البطاقة مجاناً</span>
        </div>

        <div className="space-y-3 max-w-3xl">
          <h1
            id="hero-heading"
            className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-foreground"
          >
            خلي شغلك يوصلك لحد عندك — عمولة{" "}
            <span dir="ltr" className="tabular-nums text-accent-text">
              0%
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed max-w-2xl">
            اسمح لأهالي السويس يلاقوا رقمك ومهنتك بسهولة ويتواصلوا معاك مباشرة بالمكالمات أو الواتساب — من غير وسطاء ولا سماسرة.
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-2">
          <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
            <span>
              عمولة{" "}
              <span dir="ltr" className="tabular-nums">
                0%
              </span>{" "}
              على شغلك
            </span>
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
            <span>
              تبدأ الباقات من{" "}
              <span dir="ltr" className="tabular-nums">
                {formatMetricNumber(500)}
              </span>{" "}
              ج.م / شهر بعد الاعتماد
            </span>
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
            <span>
              دخول سريع بحساب{" "}
              <span dir="ltr" translate="no">
                Google
              </span>{" "}
              أو البريد
            </span>
          </li>
        </ul>

        <HeroSessionActions />

        <p className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>
            التسجيل ومراجعة البطاقة مجاناً — لا تدفع أي مبلغ إلا بعد موافقة الإدارة على حسابك
          </span>
        </p>
      </div>
    </section>
  );
}
