import { Phone, Headphones } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getAdminContact } from "@/lib/constants";
import { formatPhoneNumber } from "@/lib/utils";

export function HomeContactSection() {
  const adminContact = getAdminContact();
  const formattedPhone = formatPhoneNumber(adminContact.phone);

  return (
    <section aria-labelledby="home-contact-title" className="rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 shadow-[var(--card-shadow)] text-center space-y-6">
      <div className="mx-auto flex size-12 sm:size-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Headphones className="size-6 sm:size-7" aria-hidden="true" />
      </div>

      <div className="space-y-2 max-w-xl mx-auto">
        <h2 id="home-contact-title" className="text-xl sm:text-2xl font-bold text-foreground">
          محتاج مساعدة أو استفسار؟
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          فريق دليل الصنايعية بالسويس جاهز لمساعدتك في العثور على الفني المناسب أو استقبال أي ملاحظات حول المنصة.
        </p>
      </div>

      {/* أزرار الاتصال والواتساب السريعة مع الإدارة */}
      <div className="max-w-md mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <a
          href={adminContact.phoneLink}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={`اتصال بإدارة المنصة: ${adminContact.phone}`}
        >
          <Phone className="size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>اتصال هاتفي</span>
          <span dir="ltr" className="font-mono text-xs opacity-90 ms-1">
            ({formattedPhone})
          </span>
        </a>

        <a
          href={adminContact.whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label="تواصل مع إدارة المنصة عبر واتساب"
        >
          <WhatsAppIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>مراسلة واتساب</span>
        </a>
      </div>

      <p className="text-[11px] text-muted-foreground pt-1">
        المنصة مجانية 100% لأهل السويس، وتهدف لتسهيل الوصول المباشر بين العميل والفني بدون أي وسيط أو عمولة.
      </p>
    </section>
  );
}
