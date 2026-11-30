import Link from "next/link";
import { Headphones, MessageSquareText, Phone, Wrench } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getAdminContact } from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import { formatPhoneNumber } from "@/lib/utils";
import { ContactForm } from "./ContactForm";

export async function HomeContactSection() {
  const publicSettings = await getPublicAppSettings();
  const adminContact = getAdminContact({
    phone: publicSettings.admin_phone,
    whatsapp: publicSettings.admin_whatsapp,
  });
  const formattedPhone = formatPhoneNumber(adminContact.phone);

  return (
    <div id="contact-us" className="space-y-4">
      {/* بانر منفصل لطلب فني عبر المنصة */}
      <Link
        href="/request-technician"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-card border border-accent/25 bg-accent/5 p-5 text-start transition-colors hover:border-accent"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
            <Wrench className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-sm sm:text-base font-bold text-foreground">
              محتاج صنايعي؟
            </span>
            <span className="block text-xs sm:text-sm text-muted-foreground">
             اطلبه دلوقتي
            </span>
          </div>
        </div>
        <span className="shrink-0 text-xs sm:text-sm font-bold text-accent-text">
          اطلب فني عبر المنصة ←
        </span>
      </Link>

      <section
        aria-labelledby="home-contact-title"
        className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-8 shadow-[var(--card-shadow)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* عمود معلومات المساعدة والتواصل السريع */}
          <div className="lg:col-span-5 space-y-5 text-start">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <Headphones className="size-6" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="home-contact-title"
                  className="text-xl sm:text-2xl font-bold text-foreground leading-snug"
                >
                  محتاج مساعدة أو استفسار؟
                </h2>
                <p className="text-xs font-semibold text-muted-foreground">
                  فريق دليل الصنايعية بالسويس
                </p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">
              فريق المنصة جاهز لمساعدتك في استقبال ملاحظاتك واقتراحاتك عبر النموذج
              المباشر أو التواصل الفوري.
            </p>

            {/* أزرار الاتصال والواتساب السريعة مع الإدارة */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <a
                href={adminContact.phoneLink}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
                aria-label={`اتصال بإدارة المنصة: ${adminContact.phone}`}
              >
                <Phone className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>اتصال هاتفي</span>
                <span
                  dir="ltr"
                  className="text-xs tabular-nums opacity-90 ms-1"
                >
                  ({formattedPhone})
                </span>
              </a>

              <a
                href={adminContact.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-on-action transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
                aria-label="تواصل مع إدارة المنصة عبر واتساب"
              >
                <WhatsAppIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>مراسلة واتساب</span>
              </a>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed pt-3 border-t border-border">
              المنصة مجانية 100% لأهل السويس، وتهدف لتسهيل الوصول المباشر بين العميل والصنايعي بدون أي وسيط أو عمولة.
            </p>
          </div>

          {/* عمود نموذج إرسال رسالة مباشرة للإدارة */}
          <div className="lg:col-span-7 pt-6 border-t border-border lg:pt-0 lg:border-t-0 lg:border-s lg:ps-8 space-y-4">
            <div className="flex items-center gap-2.5 text-start">
              <MessageSquareText
                className="size-5 text-accent shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                أرسل لنا رسالة
              </h3>
            </div>

            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
}
