import {
  BarChart3,
  Lock,
  PhoneCall,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { formatMetricNumber } from "@/lib/utils";

const BENEFIT_ITEMS = [
  {
    icon: PhoneCall,
    title: "عمولة 0% على شغلك وتواصل مباشر",
    description:
      "كل مكالمة أو رسالة واتساب بتوصلك مباشرة من العميل على رقمك بدون أي نسبة أو خصم على أجرك.",
  },
  {
    icon: Wallet,
    title: "تسجيل ومراجعة مجانية بدون دفع مسبق",
    description:
      "التسجيل ومراجعة الحساب مجاناً — لا تدفع أي مبلغ إلا بعد موافقة الإدارة على حسابك واختيار باقتك.",
  },
  {
    icon: ShieldCheck,
    title: "شارة «موثق» وتقييمات حقيقية",
    description:
      "حسابك المعتمد وتقييمات أهالي السويس الحقيقية بتبني ثقة أكبر وتخلي العميل يختارك الأول.",
  },
  {
    icon: BarChart3,
    title: "متابعة المشاهدات ونقرات الاتصال من موبايلك",
    description:
      "لوحة تحكم بسيطة بتعرفك كام عميل زار ملفك وضغط على زر الاتصال أو الواتساب.",
  },
] as const;

/**
 * قسم مزايا الانضمام للدليل وبطاقة طمأنة خصوصية صورة البطاقة
 */
export function LandingBenefitsAndPrivacy() {
  return (
    <section
      id="benefits"
      aria-labelledby="benefits-heading"
      className="scroll-mt-20 w-full bg-background py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-1.5 text-start">
          <h2
            id="benefits-heading"
            className="text-xl sm:text-2xl font-bold text-foreground"
          >
            ليه تسجّل في دليل الصنايعية؟
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            كل اللي محتاجه عشان توصل لعملاء أكتر في السويس من موبايلك، بشروط واضحة ومن غير لف ودوران.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {BENEFIT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="flex items-start gap-3.5 text-start">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-elevated text-accent-text">
                  <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <div
          role="note"
          aria-labelledby="privacy-note-heading"
          className="rounded-card border border-border bg-elevated p-5 space-y-3 text-start"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent">
              <Lock className="size-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <h3
              id="privacy-note-heading"
              className="text-base sm:text-lg font-bold text-foreground"
            >
              ليه بنطلب صورة وجه البطاقة فقط؟
            </h3>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-foreground leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>
                <strong>وجه البطاقة فقط:</strong> بنطلب صورة الوجه الأمامي للبطاقة للتأكد من جدية الحساب وحماية سمعة الصنايعية في السويس.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>
                <strong>لا تظهر للعملاء نهائياً:</strong> صورة وجه البطاقة سرية بالكامل ومستحيل يراها أي عميل أو زائر في الدليل.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>
                <strong>مخزّنة ومشفّرة للمراجعة اليدوية ومقفولة بعد القبول:</strong> تُحفظ في مخزن خاص ومقيد لمراجعة الإدارة خلال أقل من{" "}
                <span dir="ltr" className="tabular-nums font-bold">
                  {formatMetricNumber(24)}
                </span>{" "}
                ساعة وتُقفل بعد اعتماد الحساب.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
