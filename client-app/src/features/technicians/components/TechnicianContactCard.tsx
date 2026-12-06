import { Phone, ShieldCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import {
  formatArabicDate,
  formatPhoneNumber,
} from "@/lib/utils";
import { FavoriteButton } from "@/features/favorites";
import type { PublicTechnician } from "../types";
import { buildTechnicianContactLinks } from "../utils";
import { CopyPhoneButton } from "./CopyPhoneButton";
import { ShareButtons } from "./ShareButtons";
import { TrackedContactLink } from "./TrackedContactLink";

export interface TechnicianContactCardProps {
  technician: PublicTechnician;
  categorySlug?: string;
  className?: string;
}

/**
 * كارت الاتصال السريع والتواصل المباشر الملتصق في السايدبار
 */
export function TechnicianContactCard({
  technician,
  className = "",
}: TechnicianContactCardProps) {
  const isOverridden = technician.is_contact_overridden === true;
  const { telLink, waLink } = buildTechnicianContactLinks(
    technician.phone,
    technician.whatsapp,
    technician.full_name,
    {
      isOverridden: technician.is_contact_overridden,
      categoryName: technician.category_name,
      areaName: technician.area_name,
    }
  );
  const formattedPhone = formatPhoneNumber(technician.phone);
  const joinedDate = formatArabicDate(technician.created_at);

  return (
    <div
      className={`flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-[var(--card-shadow)] xl:p-6 ${className}`}
    >
      {/* رأس كارت الاتصال: شارة الجاهزية والتوثيق */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-action/40 bg-action/15 px-3 py-1 text-xs font-bold text-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping motion-reduce:animate-none rounded-full bg-action opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-action" />
          </span>
          <span>
            {isOverridden
              ? "التواصل عبر خدمة عملاء الدليل"
              : "متاح للتواصل المباشر"}
          </span>
        </span>

        {technician.is_verified === true && (
          <span className="inline-flex items-center gap-1 rounded-full bg-action px-2.5 py-0.5 text-xs font-bold text-on-action shadow-2xs">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span>موثّق</span>
          </span>
        )}
      </div>

      {/* رقم الهاتف مع زر النسخ السريع */}
      <div className="rounded-2xl border border-border/80 bg-background/60 p-3.5 text-center">
        <span className="block text-xs font-medium text-muted-foreground mb-1">
          {isOverridden ? "رقم التواصل المعتمد" : "رقم الهاتف المباشر"}
        </span>
        <div className="flex items-center justify-center gap-2">
          <bdi
            className="font-mono text-xl font-extrabold tracking-wide text-foreground tabular-nums"
            dir="ltr"
          >
            {formattedPhone}
          </bdi>
          <CopyPhoneButton phone={technician.phone} iconOnly size="sm" />
        </div>
      </div>

      {/* أزرار الاتصال والواتساب */}
      <div className="flex flex-col gap-2.5">
        <TrackedContactLink
          technicianId={technician.id}
          eventType="phone_click"
          isContactOverridden={technician.is_contact_overridden}
          href={telLink}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm sm:text-base font-bold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={
            isOverridden
              ? `اتصال هاتفي بفريق الدليل بخصوص ${technician.full_name}: ${formattedPhone}`
              : `اتصال هاتفي بالفني: ${formattedPhone}`
          }
        >
          <Phone className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{isOverridden ? "اتصال هاتفي" : "اتصال هاتفي مباشر"}</span>
        </TrackedContactLink>

        <TrackedContactLink
          technicianId={technician.id}
          eventType="whatsapp_click"
          isContactOverridden={technician.is_contact_overridden}
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-3 text-sm sm:text-base font-bold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
          aria-label={
            isOverridden
              ? `مراسلة فريق الدليل عبر واتساب بخصوص الفني ${technician.full_name}`
              : `مراسلة الفني ${technician.full_name} عبر واتساب`
          }
        >
          <WhatsAppIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>مراسلة عبر واتساب</span>
        </TrackedContactLink>

        <FavoriteButton technicianId={technician.id} variant="profile" />
      </div>

      {/* نص الطمأنينة وأزرار المشاركة */}
      <div className="border-t border-border/80 pt-3 flex flex-col gap-3">
        <p className="text-center text-xs text-muted-foreground leading-tight">
          {isOverridden
            ? "تنسيق مجاني عبر إدارة الدليل — بدون أي عمولة"
            : "اتصال وتواصل مجاني 100% — بدون وسيط أو عمولة"}
        </p>
        {joinedDate && (
          <p className="text-center text-xs text-muted-foreground">
            عضو معتمد بالدليل منذ{" "}
            <span className="tabular-nums">
              {joinedDate}
            </span>
          </p>
        )}
        <div className="flex justify-center">
          <ShareButtons
            technicianId={technician.id}
            name={technician.full_name}
            categoryName={technician.category_name}
            technicianTitle={technician.category_technician_title}
            areaName={technician.area_name}
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}
