import { CheckCircle2, Camera, Clock, Globe, HelpCircle, Wallet } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import { IdCardPrivacyNotice } from "./IdCardPrivacyNotice";

const ROADMAP_STEPS = [
  {
    step: "1",
    icon: Clock,
    title: "مراجعة البطاقة بسرية",
    description:
      "يراجع فريق الإدارة صورة البطاقة مجاناً للتأكد من تطابق الاسم، وتتم المراجعة عادة خلال أقل من 24 ساعة.",
  },
  {
    step: "2",
    icon: Wallet,
    title: "اختيار الباقة وتفعيل الاشتراك",
    description:
      "بعد اعتماد البطاقة، تختار الباقة المناسبة وتحوّل المبلغ عبر فودافون كاش أو إنستاباي وترفع صورة الإيصال من لوحة التحكم.",
  },
  {
    step: "3",
    icon: Globe,
    title: "ظهور مباشر في دليل السويس",
    description:
      "فور اعتماد الاشتراك، يظهر ملفك المهني ورقم اتصالك وواتسابك مباشرة للعملاء في منطقتك بعمولة 0%.",
  },
];

const PHOTO_TIPS = [
  "التقط الصورة في إضاءة جيدة وبدون انعكاس فلاش على النص.",
  "تأكد من ظهور زوايا البطاقة الأربع كاملة ووضوح الاسم.",
  "تُقبل صور JPG و PNG و WebP وتُضغط تلقائياً على جهازك.",
];

export interface OnboardingGuideAsideProps {
  adminWhatsapp?: string;
}

const ONBOARDING_WHATSAPP_MESSAGE =
  "السلام عليكم، أحتاج مساعدة في إكمال بيانات التسجيل ببوابة الصنايعية.";

export function OnboardingGuideAside({
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: OnboardingGuideAsideProps) {
  const whatsappTarget = adminWhatsapp?.trim() || ADMIN_WHATSAPP_NUMBER;
  const supportWhatsappUrl =
    formatEgyptianWhatsAppUrl(whatsappTarget, ONBOARDING_WHATSAPP_MESSAGE) ||
    formatEgyptianWhatsAppUrl(ADMIN_WHATSAPP_NUMBER, ONBOARDING_WHATSAPP_MESSAGE);

  return (
    <aside
      aria-label="دليل إكمال البيانات والمراجعة"
      className="lg:sticky lg:top-24 space-y-4 text-start"
    >
      <div className="hidden lg:block">
        <IdCardPrivacyNotice />
      </div>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5 shadow-[var(--card-shadow)] space-y-4">
        <h2 className="text-base font-bold text-foreground">
          ماذا يحدث بعد إرسال البيانات؟
        </h2>

        <ol className="space-y-3">
          {ROADMAP_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="flex items-start gap-3 rounded-xl border border-border bg-elevated p-3.5"
              >
                <span
                  dir="ltr"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-bold text-on-accent tabular-nums mt-0.5"
                >
                  {item.step}
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <Icon
                      className="size-4 shrink-0 text-accent-text"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5 shadow-[var(--card-shadow)] space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Camera
            className="size-4 shrink-0 text-accent-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h2>نصائح لوضوح صورة البطاقة</h2>
        </div>

        <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed">
          {PHOTO_TIPS.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <CheckCircle2
                className="size-3.5 shrink-0 mt-0.5 text-action-text"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5 shadow-[var(--card-shadow)] space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <HelpCircle
            className="size-4 shrink-0 text-accent-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h2>هل تواجه مشكلة في إكمال التسجيل؟</h2>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          إذا واجهت أي صعوبة في رفع صورة البطاقة أو إرسال البيانات، تواصل مع
          فريق الإدارة مباشرة عبر واتساب لمساعدتك فوراً.
        </p>

        <a
          href={supportWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <WhatsAppIcon className="size-4 shrink-0" />
          <span>تواصل مع الدعم عبر واتساب</span>
        </a>
      </section>
    </aside>
  );
}
