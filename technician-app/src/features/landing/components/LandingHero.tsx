import { ArrowLeft, CheckCircle2, MapPin } from "lucide-react";
import { HeroSessionActions } from "./HeroSessionActions";
import { HeroTechnicianPreviewCard } from "./HeroTechnicianPreviewCard";

interface LandingHeroProps {
  clientAppUrl: string;
}

/**
 * القسم الافتتاحي للصفحة التعريفية لبوابة الصنايعية
 */
export function LandingHero({ clientAppUrl }: LandingHeroProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="w-full border-b border-border/60 bg-linear-to-b from-accent/[0.05] via-background to-background"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-start">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs sm:text-sm font-bold text-accent-text">
              <MapPin className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>
                بوابة صنايعية السويس • عمولة{" "}
                <span dir="ltr" className="tabular-nums">
                  0%
                </span>
              </span>
            </div>

            <div className="space-y-3 max-w-2xl">
              <h1
                id="hero-heading"
                className="text-2xl sm:text-4xl lg:text-[2.5rem] font-bold leading-snug text-foreground"
              >
                خلي شغلك يوصلك لحد عندك — عمولة{" "}
                <span dir="ltr" className="tabular-nums text-accent-text">
                  0%
                </span>
              </h1>

              <p className="max-w-xl text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed">
                اسمح لأهالي السويس يلاقوا رقمك ومهنتك بسهولة ويتواصلوا معاك مباشرة بالمكالمات أو الواتساب.
              </p>
            </div>

            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-muted-foreground">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
                <span>تسجيل في دقيقتين</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
                <span>مراجعة واعتماد الحساب مجاناً</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
                <span>مكالمات وواتساب مباشرة</span>
              </li>
            </ul>

            <HeroSessionActions />

            <div className="pt-1">
              <a
                href={clientAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-accent-text hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-lg"
              >
                <span>تبحث عن فني في السويس؟ تصفح الدليل العام</span>
                <ArrowLeft className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroTechnicianPreviewCard />
          </div>
        </div>
      </div>
    </section>
  );
}
