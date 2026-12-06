import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { formatMetricNumber } from "@/lib/utils";

export interface LandingFaqAndCtaProps {
  startingPrice?: number;
}

function buildFaqItems(startingPrice: number) {
  return [
    {
      question: `هل لازم أدفع ${formatMetricNumber(startingPrice)} جنيه دلوقتي؟`,
      answer:
        "لا تماماً. التسجيل ومراجعة وجه البطاقة مجاناً — لا تدفع أي مبلغ إلا بعد موافقة الإدارة على حسابك. بعد الاعتماد تختار الباقة المناسبة وتحوّل المبلغ عبر فودافون كاش أو إنستاباي للظهور في الدليل.",
    },
    {
      question: "هل فيه عمولة على الشغل؟",
      answer:
        "عمولة المنصة 0% نهائياً. العميل بيتواصل معاك مباشرة على رقم تليفونك أو الواتساب، والاتفاق والمحاسبة بينك وبين العميل بالكامل بدون أي وسطاء.",
    },
    {
      question: "ليه صورة البطاقة ومين بيشوفها؟",
      answer:
        "صورة وجه البطاقة بتتطلب مرة واحدة وقت التسجيل لتأكيد الهوية الحقيقية ومنع الحسابات الوهمية. الصورة مشفرة ومقفولة للإدارة فقط ومستحيل تظهر للعملاء أو لأي شخص.",
    },
    {
      question: "إزاي أفعّل أو أجدد اشتراكي؟",
      answer:
        "من داخل لوحة التحكم بعد اعتماد حسابك بتختار الباقة المناسبة لك (تبدأ من شهر أو 3 شهور أو 6 شهور أو سنة)، تحوّل المبلغ عبر فودافون كاش أو إنستاباي، وترفع صورة الإيصال عشان يتفعل أو يتمدد اشتراكك.",
    },
    {
      question: "نسيت إيميلي أو واجهتني مشكلة؟",
      answer:
        "لو نسيت كلمة المرور تقدر تعيد تعيينها بسهولة من صفحة تسجيل الدخول. ولو نسيت الإيميل أو احتجت أي مساعدة، تواصل معانا مباشرة عبر زر واتساب الإدارة أسفل الصفحة.",
    },
  ] as const;
}

/**
 * قسم الأسئلة الشائعة وشريط التحويل النهائي قبل الفوتر
 */
export function LandingFaqAndCta({ startingPrice = 500 }: LandingFaqAndCtaProps) {
  const faqItems = buildFaqItems(startingPrice);
  return (
    <>
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="scroll-mt-20 w-full bg-elevated/60 border-t border-border py-12 sm:py-16"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="space-y-1.5 text-start">
            <h2
              id="faq-heading"
              className="text-xl sm:text-2xl font-bold text-foreground"
            >
              أسئلة بتتكرر قبل التسجيل
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              إجابات سريعة وواضحة عن كل التفاصيل اللي بتهمك قبل ما تبدأ.
            </p>
          </div>

          <div className="rounded-card border border-border bg-card divide-y divide-border overflow-hidden">
            {faqItems.map((item) => (
              <details key={item.question} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-start text-sm sm:text-base font-bold text-foreground select-none transition-colors hover:bg-elevated/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent">
                  <span>{item.question}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-4 sm:px-5 pb-4 pt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed text-start border-t border-border/60 bg-elevated/30">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="prefooter-cta-heading"
        className="w-full bg-elevated border-t border-border"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-start">
          <div className="space-y-1">
            <h2
              id="prefooter-cta-heading"
              className="text-lg sm:text-xl font-bold text-foreground"
            >
              جاهز تظهر قدام عملاء السويس بدون عمولة؟
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              أنشئ ملفك في دقائق وابدأ باستقبال مكالمات ورسائل أهالي السويس مباشرة.
            </p>
          </div>

          <Link
            href="/login?tab=signup"
            className="inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm sm:text-base font-bold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>سجّل حسابك مجاناً الآن</span>
            <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
