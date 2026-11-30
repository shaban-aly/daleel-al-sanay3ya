import { Headphones, Phone, ShieldCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getAdminContact } from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import { formatEgyptianWhatsAppUrl, formatPhoneNumber } from "@/lib/utils";

export async function RequestDirectContactCard() {
  const publicSettings = await getPublicAppSettings();
  const adminContact = getAdminContact({
    phone: publicSettings.admin_phone,
    whatsapp: publicSettings.admin_whatsapp,
  });
  const formattedPhone = formatPhoneNumber(adminContact.phone);
  const requestWhatsAppUrl = formatEgyptianWhatsAppUrl(
    adminContact.whatsapp,
    "السلام عليكم، أرغب في طلب المساعدة للوصول إلى فني متاح في السويس."
  );

  return (
    <section
      aria-labelledby="request-direct-title"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5 text-start"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <Headphones className="size-6" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1
            id="request-direct-title"
            className="text-xl md:text-2xl font-bold leading-snug text-foreground"
          >
            اطلب فني عبر المنصة
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            فريق دليل الصنايعية بالسويس — مجاني 100% بدون وسيط أو عمولة
          </p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed">
        لو لم تجد الفني المناسب أثناء التصفح أو احتجت مساعدة سريعة، يستقبل فريق
        دليل الصنايعية طلبك ويساعدك في الوصول الي الصنايعي والتواصل مع صنايعي متاح في منطقتك
        بالسويس. تعمل المنصة كدليل خدمي مجاني للربط المباشر فقط، ويتم الاتفاق على
        المعاينة والتكلفة مباشرة مع الفني.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href={requestWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="طلب فني عبر واتساب إدارة المنصة"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-4 py-2.5 text-sm sm:text-base font-semibold text-on-action transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
        >
          <WhatsAppIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>طلب فوري عبر واتساب</span>
        </a>

        <a
          href={adminContact.phoneLink}
          aria-label={`اتصال هاتفي بفريق المنصة: ${adminContact.phone}`}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm sm:text-base font-semibold text-on-accent transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
        >
          <Phone className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>اتصال هاتفي</span>
          <span dir="ltr" className="font-mono text-xs tabular-nums opacity-90 ms-1">
            ({formattedPhone})
          </span>
        </a>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-border text-xs font-semibold text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-action" strokeWidth={2} aria-hidden="true" />
        <span>
          أو سجّل بياناتك في النموذج السريع بالأسفل لتوثيق الطلب برقم مرجعي ومتابعته معك.
        </span>
      </div>
    </section>
  );
}
