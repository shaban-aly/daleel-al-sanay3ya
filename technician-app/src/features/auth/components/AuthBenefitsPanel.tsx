import type { ReactNode } from "react";
import { ShieldCheck, PhoneCall, Sparkles, Gift } from "lucide-react";

const BENEFITS: Array<{
  id: string;
  icon: typeof Gift;
  title: ReactNode;
  description: string;
  tone: "accent" | "action" | "warning";
}> = [
  {
    id: "trial",
    icon: Gift,
    title: "شهر تجريبي مجاني عند الاعتماد",
    description:
      "احصل على 30 يوماً ظهور مجاني في دليل السويس فور مراجعة البطاقة واعتماد حسابك.",
    tone: "accent",
  },
  {
    id: "zero-commission",
    icon: PhoneCall,
    title: "عمولة 0% وتواصل مباشر",
    description:
      "العملاء يتصلون بك أو يراسلونك على واتساب مباشرة بدون أي وسطاء أو خصومات على شغلك.",
    tone: "action",
  },
  {
    id: "verified-badge",
    icon: ShieldCheck,
    title: "شارة «موثق» وتقييمات حقيقية",
    description:
      "ابنِ سمعتك بتقييمات العملاء الحقيقية وتميز بشارة التوثيق لزيادة ثقة أهالي السويس.",
    tone: "accent",
  },
  {
    id: "google-login",
    icon: Sparkles,
    title: (
      <>
        دخول سريع بحساب{" "}
        <span dir="ltr" translate="no">
          Google
        </span>
      </>
    ),
    description:
      "سجّل دخولك بضغطة واحدة بحساب جوجل أو بالبريد الإلكتروني وتابع إحصائيات صفحتك بسهولة.",
    tone: "warning",
  },
];

const toneStyles = {
  accent: "bg-accent/10 text-accent-text",
  action: "bg-action/15 text-action-text",
  warning: "bg-warning/15 text-warning-text",
};

export function AuthBenefitsPanel() {
  return (
    <section
      aria-labelledby="auth-benefits-heading"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5 text-start"
    >
      <div className="space-y-1.5">
        <h2
          id="auth-benefits-heading"
          className="text-lg sm:text-xl font-bold leading-snug text-foreground text-balance"
        >
          انضم لدليل الصنايعية في السويس واستقبل طلبات عملائك مباشرة
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          صفحة تعريفية احترافية باسمك ومهنتك ومنطقتك مع متابعة فورية للمشاهدات ونقرات الاتصال.
        </p>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {BENEFITS.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.id}
              className="rounded-xl border border-border bg-elevated p-4 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${toneStyles[item.tone]}`}
                >
                  <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold text-foreground leading-snug">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {item.description}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-4 py-3 text-xs text-muted-foreground">
        <span>مدة المراجعة المعتادة للبطاقة بعد التسجيل</span>
        <span className="font-bold text-foreground tabular-nums">
          أقل من <span dir="ltr">24</span> ساعة
        </span>
      </div>
    </section>
  );
}
