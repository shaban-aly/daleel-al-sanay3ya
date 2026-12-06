"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Phone, MapPin, ShieldCheck, Star } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { buildAvatarUrl } from "@/lib/storage";
import { getCategoryColorVar } from "@/lib/utils";
import { CategoryIcon } from "@/features/categories";
import { FavoriteButton } from "@/features/favorites";
import type { TechnicianCardProps } from "../types";
import { buildTechnicianContactLinks } from "../utils";
import { TrackedContactLink } from "./TrackedContactLink";

export function TechnicianCard({
  technician,
  categorySortOrder,
  priority = false,
}: TechnicianCardProps) {
  const [imageError, setImageError] = useState(false);
  const avatarSrc = buildAvatarUrl(technician.avatar_url);

  // إذا لم يتم تمرير categorySortOrder، نولّد ترشيحاً لونياً متسقاً بناءً على اسم أو معرف المهنة
  let effectiveSortOrder = categorySortOrder;
  if (typeof effectiveSortOrder !== "number" && technician.category_name) {
    let hash = 0;
    for (let i = 0; i < technician.category_name.length; i++) {
      hash = (hash << 5) - hash + technician.category_name.charCodeAt(i);
      hash |= 0;
    }
    effectiveSortOrder = Math.abs(hash);
  }

  const colorVar = getCategoryColorVar(effectiveSortOrder ?? 0);
  const firstLetter = technician.full_name ? technician.full_name.trim().charAt(0) : "ص";

  const isOverridden = technician.is_contact_overridden === true;

  // روابط الاتصال والمراسلة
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

  const hasImage = Boolean(avatarSrc && !imageError);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--card-shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-md">
      {/* زر المفضلة العائم خارج الرابط لضمان صحة شجرة HTML5 */}
      <div className="absolute end-2.5 top-2.5 z-20">
        <FavoriteButton technicianId={technician.id} variant="card" />
      </div>

      {/* 1. مساحة الكارت التفاعلية (الصورة + التفاصيل) كرابط واحد لبروفايل الصنايعي */}
      <Link
        href={`/technicians/${technician.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-t-[var(--radius-card)]"
        aria-label={`عرض الملف الشخصي للفني ${technician.full_name}`}
      >
        {/* حاوية الصورة بنسبة 4:3 الأيقونية */}
        <div className="relative aspect-4/3 w-full overflow-hidden bg-accent/10">
          {hasImage ? (
            <Image
              src={avatarSrc!}
              alt={technician.full_name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
              priority={priority}
            />
          ) : (
            /* أفاتار بديل فخم وأنيق في المنتصف بتدرج لوني دلالي */
            <div
              className="relative flex h-full w-full items-center justify-center select-none overflow-hidden"
              style={{
                background: `linear-gradient(135deg, color-mix(in srgb, var(${colorVar}) 12%, var(--card)), color-mix(in srgb, var(${colorVar}) 26%, var(--card)))`,
              }}
            >
              {/* أيقونة المهنة خافتة كعلامة مائية جمالية */}
              <CategoryIcon
                name={technician.category_name ?? undefined}
                className="absolute -bottom-3 -end-3 size-28 opacity-15 pointer-events-none transition-transform duration-500 group-hover:scale-110"
                style={{ color: `var(${colorVar})` }}
              />

              {/* دائرة الأفاتار بحرف الاسم الأول بتصميم جذاب */}
              <div
                className="relative flex size-20 items-center justify-center rounded-full shadow-md transition-transform duration-500 group-hover:scale-105"
                style={{
                  backgroundColor: `color-mix(in srgb, var(${colorVar}) 18%, var(--card))`,
                  border: `2px solid color-mix(in srgb, var(${colorVar}) 45%, transparent)`,
                  color: "var(--foreground)",
                }}
              >
                <span className="text-3xl font-bold">
                  {firstLetter}
                </span>
              </div>
            </div>
          )}

          {/* تدرج ظلي سفلي ناعم يبرز شارة المنطقة على أي خلفية صورة */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-background/70 via-background/25 to-transparent" />

          {/* شارة التوثيق العائمة في الزاوية العلوية — تُعرض حصراً عند is_verified === true */}
          {technician.is_verified === true && (
            <div className="absolute start-2.5 top-2.5 z-10">
              <span
                className="inline-flex items-center gap-1 rounded-full bg-action px-2.5 py-1 text-xs font-bold text-on-action shadow-xs select-none"
                title="فني معتمد وموثق"
              >
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                <span>موثّق</span>
              </span>
            </div>
          )}

          {/* شارة المنطقة العائمة في الزاوية السفلية */}
          <div className="absolute start-2.5 bottom-2.5 z-10">
            <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/90 px-2.5 py-0.5 text-xs font-bold text-foreground shadow-2xs backdrop-blur-md select-none">
              <MapPin className="size-3 shrink-0 text-accent" aria-hidden="true" />
              <span>{technician.area_name}</span>
            </span>
          </div>
        </div>

        {/* 2. جسم الكارت (Body) */}
        <div className="flex flex-1 flex-col p-3.5 sm:p-4 text-start">
          {/* اسم الفني */}
          <h3 className="truncate text-base sm:text-lg font-bold text-foreground transition-colors group-hover:text-accent">
            {technician.full_name}
          </h3>

          {/* شارة التخصص والمهنة + التقييم */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold select-none border"
              style={{
                backgroundColor: `color-mix(in srgb, var(${colorVar}) 12%, transparent)`,
                borderColor: `color-mix(in srgb, var(${colorVar}) 25%, transparent)`,
                color: "var(--foreground)",
              }}
            >
              <CategoryIcon
                name={technician.category_name ?? undefined}
                className="size-3.5 shrink-0"
                style={{ color: `var(${colorVar})` }}
              />
              <span>{technician.category_name}</span>
            </span>

            {technician.reviews_count > 0 ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-bold text-foreground select-none"
                aria-label={`التقييم ${Number(technician.avg_rating).toFixed(1)} من 5 من ${technician.reviews_count} تقييم`}
              >
                <Star className="size-3.5 shrink-0 text-warning fill-warning" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums font-mono">
                  {Number(technician.avg_rating).toFixed(1)}
                </span>
                <span dir="ltr" className="text-muted-foreground font-normal tabular-nums font-mono">
                  ({technician.reviews_count})
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-semibold text-muted-foreground select-none">
                <Star className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>جديد</span>
              </span>
            )}
          </div>

          {/* نبذة قصيرة عن الصنايعي */}
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {technician.bio || "فني معتمد ومتاح لتنفيذ الأعمال والخدمات المطلوبة بالسويس بأعلى معايير الدقة والأمانة."}
          </p>
        </div>
      </Link>

      {/* 3. الفوتر وأزرار التواصل السريع (50/50 ومساحة لمس مريحة) */}
      <div className="border-t border-border bg-background/40 p-2.5 sm:p-3">
        <div className="grid grid-cols-2 gap-2">
          <TrackedContactLink
            technicianId={technician.id}
            eventType="phone_click"
            isContactOverridden={technician.is_contact_overridden}
            href={telLink}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs sm:text-sm font-bold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
            aria-label={
              isOverridden
                ? `اتصال هاتفي بفريق الدليل لطلب الفني ${technician.full_name}`
                : `اتصال هاتفي بالفني ${technician.full_name}`
            }
          >
            <Phone className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>اتصال</span>
          </TrackedContactLink>

          <TrackedContactLink
            technicianId={technician.id}
            eventType="whatsapp_click"
            isContactOverridden={technician.is_contact_overridden}
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-action px-3 py-2 text-xs sm:text-sm font-bold text-on-action transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none text-center shadow-xs"
            aria-label={
              isOverridden
                ? `مراسلة فريق الدليل عبر واتساب لطلب الفني ${technician.full_name}`
                : `مراسلة الفني ${technician.full_name} عبر واتساب`
            }
          >
            <WhatsAppIcon className="size-4 shrink-0" aria-hidden="true" />
            <span>واتساب</span>
          </TrackedContactLink>
        </div>
      </div>
    </article>
  );
}
