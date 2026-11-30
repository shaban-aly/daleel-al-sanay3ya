import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  IdCard,
  PhoneCall,
} from "lucide-react";

interface ChecklistItem {
  id: string;
  icon: typeof IdCard;
  title: ReactNode;
  description: ReactNode;
  tone: "accent" | "action" | "warning";
}

const READINESS_ITEMS: ChecklistItem[] = [
  {
    id: "id-card",
    icon: IdCard,
    title: "صورة واضحة لوجه البطاقة الشخصية فقط",
    description:
      "سرية ومشفرة للمراجعة اليدوية وتأكيد الهوية، ولا تظهر للعملاء نهائياً.",
    tone: "accent",
  },
  {
    id: "phone-whatsapp",
    icon: PhoneCall,
    title: "رقم موبايل وواتساب شغال في السويس",
    description: (
      <>
        لاستقبال طلبات العملاء مباشرة من الدليل بعمولة{" "}
        <span dir="ltr" className="font-bold text-foreground tabular-nums">
          0%
        </span>
        .
      </>
    ),
    tone: "action",
  },
  {
    id: "craft-area",
    icon: Briefcase,
    title: "نبذة قصيرة عن تخصصك ومنطقتك في السويس",
    description:
      "حدد مهنتك الأساسية ومناطق شغلك حتى يسهل على أهالي السويس الوصول إليك.",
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
      aria-labelledby="auth-readiness-heading"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5 text-start"
    >
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent-text">
          <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
          <span>تجهيز سريع قبل التسجيل</span>
        </div>
        <h2
          id="auth-readiness-heading"
          className="text-lg sm:text-xl font-bold leading-snug text-foreground text-balance"
        >
          خطوتك القادمة تستغرق دقيقتين — جهّز معك:
        </h2>
      </div>

      <ul className="space-y-3">
        {READINESS_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.id}
              className="flex items-start gap-3 rounded-xl border border-border bg-elevated p-4"
            >
              <span
                className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${toneStyles[item.tone]}`}
              >
                <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-foreground leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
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

      <div className="pt-1 text-start">
        <Link
          href="/?preview=1"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold text-accent-text hover:underline underline-offset-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>تعرّف على تفاصيل المنصة والباقات</span>
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
