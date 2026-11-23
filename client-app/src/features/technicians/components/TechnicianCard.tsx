import Link from "next/link";
import { Phone, MessageCircle, MapPin, Briefcase, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { buildAvatarUrl } from "@/lib/storage";
import {
  formatEgyptianWhatsAppUrl,
  formatTelUrl,
  getCategoryColorVar,
} from "@/lib/utils";
import type { TechnicianCardProps } from "../types";

export function TechnicianCard({
  technician,
  categorySortOrder = 0,
}: TechnicianCardProps) {
  const avatarSrc = buildAvatarUrl(technician.avatar_url);
  const colorVar = getCategoryColorVar(categorySortOrder);
  const firstLetter = technician.full_name ? technician.full_name.charAt(0) : "ص";

  const telLink = formatTelUrl(technician.phone);
  const waMessage = `السلام عليكم يا أسطى ${technician.full_name}، شفت رقمك على دليل الصنايعية ومحتاج استفسر عن شغل.`;
  const waLink = formatEgyptianWhatsAppUrl(technician.whatsapp, waMessage);

  return (
    <article className="group flex flex-col justify-between rounded-[var(--radius-card)] bg-card border border-border p-4 sm:p-5 shadow-[var(--card-shadow)] hover:border-accent transition-all duration-200">
      <div>
        {/* الصف العلوي: الصورة الشخصية + الاسم + شارة التوثيق + سطر المهنة والمنطقة */}
        <div className="flex items-start gap-3.5">
          <Link
            href={`/technicians/${technician.id}`}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full"
            aria-label={`عرض الملف التعريفي للفني ${technician.full_name}`}
          >
            <Avatar className="size-14 border border-border shadow-xs">
              {avatarSrc && (
                <AvatarImage
                  src={avatarSrc}
                  alt={technician.full_name}
                  loading="lazy"
                />
              )}
              <AvatarFallback
                colorVar={colorVar}
                className="text-lg font-bold"
              >
                {firstLetter}
              </AvatarFallback>
            </Avatar>
          </Link>

          <div className="min-w-0 flex-1 text-start">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Link
                href={`/technicians/${technician.id}`}
                className="text-base font-bold text-foreground hover:text-accent transition-colors truncate block"
              >
                {technician.full_name}
              </Link>

              {/* شارة التوثيق المعتمدة */}
              <span className="inline-flex items-center gap-1 rounded-full bg-action/15 text-action px-2.5 py-0.5 text-xs font-bold border border-action/20 shrink-0">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <span>موثّق</span>
              </span>
            </div>

            {/* تصنيف المهنة والمنطقة */}
            <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>{technician.category_name}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{technician.area_name}</span>
              </span>
            </div>
          </div>
        </div>

        {/* نبذة عن الصنايعي */}
        {technician.bio && (
          <p className="mt-3.5 text-sm text-muted-foreground leading-relaxed line-clamp-2 text-start">
            {technician.bio}
          </p>
        )}
      </div>

      {/* زوج أزرار الاتصال والواتساب بنسبة 50/50 ومساحة لمس مريحة min-h-12 */}
      <div className="mt-5 pt-3.5 border-t border-border grid grid-cols-2 gap-2.5">
        <a
          href={telLink}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={`اتصال بالفني ${technician.full_name}`}
        >
          <Phone className="size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>اتصال</span>
        </a>

        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-action px-3 py-2 text-sm font-semibold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={`مراسلة الفني ${technician.full_name} عبر واتساب`}
        >
          <MessageCircle className="size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>واتساب</span>
        </a>
      </div>
    </article>
  );
}
