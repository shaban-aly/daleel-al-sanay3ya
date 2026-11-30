import { formatMetricNumber } from "@/lib/utils";

/**
 * قسم خطوات الانضمام الثلاث لتوضيح رحلة التسجيل والتفعيل
 */
export function LandingHowItWorks() {
  return (
    <section id="steps" aria-labelledby="steps-heading" className="scroll-mt-20 space-y-5">
      <div className="space-y-1.5 text-start">
        <h2
          id="steps-heading"
          className="text-xl sm:text-2xl font-bold text-foreground"
        >
          تبدأ إزاي في{" "}
          <span dir="ltr" className="tabular-nums">
            {formatMetricNumber(3)}
          </span>{" "}
          خطوات؟
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          من موبايلك وفي دقائق معدودة، تجهز ملفك وتظهر قدام عملاء منطقتك في السويس.
        </p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <li className="rounded-card border border-border bg-card p-4 sm:p-5 shadow-card space-y-2.5 text-start">
          <span
            dir="ltr"
            className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent tabular-nums"
          >
            1
          </span>
          <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug">
            سجّل وارفع وش البطاقة بالموبايل في دقيقتين
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            افتح حساب بحساب{" "}
            <span dir="ltr" translate="no">
              Google
            </span>{" "}
            أو بالبريد، واكتب اسمك ورقمك ومهنتك ومناطق شغلك في السويس.
          </p>
        </li>

        <li className="rounded-card border border-border bg-card p-4 sm:p-5 shadow-card space-y-2.5 text-start">
          <span
            dir="ltr"
            className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent tabular-nums"
          >
            2
          </span>
          <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug">
            مراجعة مجانية في أقل من{" "}
            <span dir="ltr" className="tabular-nums">
              {formatMetricNumber(24)}
            </span>{" "}
            ساعة ثم تفعيل الباقة
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            فريق الإدارة يراجع بياناتك وصورة البطاقة مجاناً، وبمجرد الموافقة تختار الباقة المناسبة وتفعّل اشتراكك للظهور في الدليل.
          </p>
        </li>

        <li className="rounded-card border border-border bg-card p-4 sm:p-5 shadow-card space-y-2.5 text-start">
          <span
            dir="ltr"
            className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent tabular-nums"
          >
            3
          </span>
          <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug">
            استقبل مكالمات وواتساب العملاء في منطقتك مباشرة
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            أهالي السويس بيتواصلوا معاك مباشرة عبر الهاتف أو الواتساب على شغلك بعمولة{" "}
            <span dir="ltr" className="tabular-nums font-semibold text-foreground">
              0%
            </span>
            .
          </p>
        </li>
      </ol>
    </section>
  );
}
