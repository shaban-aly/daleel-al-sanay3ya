import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import { TrackedContactLink } from "./TrackedContactLink";

export interface StickyProfileBarProps {
  technicianId: string;
  phone: string;
  whatsapp: string;
  fullName: string;
}

export function StickyProfileBar({
  technicianId,
  phone,
  whatsapp,
  fullName,
}: StickyProfileBarProps) {
  const telLink = formatTelUrl(phone);
  const waMessage = `السلام عليكم يا أسطى ${fullName}، شفت بروفايلك على دليل الصنايعية ومحتاج استفسر عن شغل.`;
  const waLink = formatEgyptianWhatsAppUrl(whatsapp, waMessage);

  return (
    <aside
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-elevated/95 backdrop-blur-md border-t border-border px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] shadow-[var(--bar-shadow)]"
      aria-label="خيارات التواصل المباشر السريعة"
    >
      <div className="mx-auto max-w-xl grid grid-cols-2 gap-3">
        <TrackedContactLink
          technicianId={technicianId}
          eventType="phone_click"
          href={telLink}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2 text-base font-semibold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={`اتصال هاتفي بالفني ${fullName}`}
        >
          <Phone className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>اتصال هاتفي</span>
        </TrackedContactLink>

        <TrackedContactLink
          technicianId={technicianId}
          eventType="whatsapp_click"
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-3 py-2 text-base font-semibold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={`مراسلة الفني ${fullName} عبر واتساب`}
        >
          <WhatsAppIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>واتساب فوري</span>
        </TrackedContactLink>
      </div>
    </aside>
  );
}
