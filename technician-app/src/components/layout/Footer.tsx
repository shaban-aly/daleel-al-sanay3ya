import { Phone, ExternalLink } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import {
  APP_NAME,
  DEVELOPER_NAME,
  DEVELOPER_WEBSITE_URL,
  getClientAppUrl,
} from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import { formatEgyptianWhatsAppUrl, formatPhoneNumber } from "@/lib/utils";

const DEFAULT_SUPPORT_MESSAGE =
  "السلام عليكم، أحتاج مساعدة بخصوص حسابي في بوابة الصنايعية.";

export async function Footer() {
  const currentYear = new Date().getFullYear();
  const settings = await getPublicAppSettings();
  const clientAppUrl = getClientAppUrl();
  const phoneLink = `tel:${settings.adminPhone}`;
  const whatsappLink = formatEgyptianWhatsAppUrl(
    settings.adminWhatsapp,
    DEFAULT_SUPPORT_MESSAGE
  );

  return (
    <footer className="border-t border-border bg-card/60 backdrop-blur-xs transition-colors">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              {APP_NAME} — بوابة الصنايعية
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              تحتاج مساعدة في التسجيل أو الاشتراك؟ تواصل مع إدارة المنصة مباشرة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={phoneLink}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong bg-elevated px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Phone className="size-3.5 text-accent-text shrink-0" aria-hidden="true" />
              <span dir="ltr" className="tabular-nums">
                {formatPhoneNumber(settings.adminPhone)}
              </span>
            </a>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-action px-3.5 py-2 text-xs font-semibold text-on-action transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <WhatsAppIcon className="size-3.5" aria-hidden="true" />
                <span>واتساب الإدارة</span>
              </a>
            )}

            <a
              href={clientAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-elevated px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>تصفح الدليل العام</span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>
            © <span dir="ltr" className="tabular-nums">{currentYear}</span> {APP_NAME} — محافظة السويس
          </p>
          <p className="flex flex-wrap items-center justify-center gap-1">
            <span>تم التطوير بواسطة</span>
            <a
              href={DEVELOPER_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-md px-1 font-bold text-accent-text transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              aria-label={`الموقع الشخصي للمطور ${DEVELOPER_NAME} (يفتح في نافذة جديدة)`}
            >
              <span dir="ltr" translate="no">
                {DEVELOPER_NAME}
              </span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
