import Link from "next/link";
import {
  ArrowRight,
  Phone,
  MessageCircle,
  MapPin,
  Briefcase,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { buildAvatarUrl } from "@/lib/storage";
import {
  formatEgyptianWhatsAppUrl,
  formatTelUrl,
  formatPhoneNumber,
  formatArabicDate,
  getCategoryColorVar,
} from "@/lib/utils";
import { StickyProfileBar } from "./StickyProfileBar";
import type { PublicTechnician } from "../types";

export interface TechnicianProfileViewProps {
  technician: PublicTechnician;
  categorySortOrder?: number;
}

export function TechnicianProfileView({
  technician,
  categorySortOrder = 0,
}: TechnicianProfileViewProps) {
  const avatarSrc = buildAvatarUrl(technician.avatar_url);
  const colorVar = getCategoryColorVar(categorySortOrder);
  const firstLetter = technician.full_name ? technician.full_name.charAt(0) : "ص";

  const telLink = formatTelUrl(technician.phone);
  const waMessage = `السلام عليكم يا أسطى ${technician.full_name}، شفت بروفايلك على دليل الصنايعية ومحتاج استفسر عن شغل.`;
  const waLink = formatEgyptianWhatsAppUrl(technician.whatsapp, waMessage);
  const formattedPhone = formatPhoneNumber(technician.phone);
  const joinedDate = formatArabicDate(technician.created_at);

  return (
    <div className="space-y-6 pb-28 sm:pb-8">
      {/* زر العودة إلى الدليل */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>العودة إلى الرئيسية</span>
        </Link>
      </div>

      {/* الكارت الرئيسي لبروفايل الصنايعي */}
      <section className="rounded-[var(--radius-card)] bg-card border border-border p-5 sm:p-7 shadow-[var(--card-shadow)]">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-start">
          {/* الصورة الشخصية الكبيرة */}
          <Avatar className="size-20 sm:size-24 border-2 border-border shadow-xs shrink-0">
            {avatarSrc && (
              <AvatarImage
                src={avatarSrc}
                alt={technician.full_name}
              />
            )}
            <AvatarFallback
              colorVar={colorVar}
              className="text-2xl font-bold"
            >
              {firstLetter}
            </AvatarFallback>
          </Avatar>

          {/* تفاصيل الاسم والمهنة والمنطقة */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {technician.full_name}
              </h1>

              {/* شارة التوثيق */}
              <div className="inline-flex justify-center sm:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-action/15 text-action px-3 py-1 text-xs font-bold border border-action/20">
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>موثّق بالرقم القومي</span>
                </span>
              </div>
            </div>

            {/* تصنيفات المهنة والمنطقة وتاريخ الانضمام */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 text-xs font-semibold text-foreground border border-border">
                <Briefcase className="size-3.5 text-accent" aria-hidden="true" />
                <span>{technician.category_name}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 text-xs font-semibold text-foreground border border-border">
                <MapPin className="size-3.5" aria-hidden="true" />
                <span>{technician.area_name}</span>
              </span>
              {joinedDate && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  <span>انضم في {joinedDate}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* نبذة عن الفني */}
        {technician.bio && (
          <div className="mt-6 pt-6 border-t border-border">
            <h2 className="text-sm font-bold text-foreground mb-2">نبذة عن الفني</h2>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {technician.bio}
            </p>
          </div>
        )}

        {/* أزرار الاتصال على الشاشات الكبيرة */}
        <div className="mt-7 pt-6 border-t border-border hidden sm:grid sm:grid-cols-2 gap-4">
          <a
            href={telLink}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
            aria-label={`اتصال هاتفي بالفني: ${formattedPhone}`}
          >
            <Phone className="size-5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>اتصال هاتفي مباشر</span>
            <span dir="ltr" className="font-mono text-sm opacity-90 ms-1">
              ({formattedPhone})
            </span>
          </a>

          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-action px-4 py-3 text-base font-semibold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
            aria-label={`مراسلة الفني ${technician.full_name} عبر واتساب`}
          >
            <MessageCircle className="size-5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>مراسلة عبر واتساب</span>
          </a>
        </div>
      </section>

      {/* الشريط الثابت السفلي على الموبايل */}
      <StickyProfileBar
        phone={technician.phone}
        whatsapp={technician.whatsapp}
        fullName={technician.full_name}
      />
    </div>
  );
}
