import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, MapPin, ShieldCheck, Users } from "lucide-react";
import { buildAvatarUrl } from "@/lib/storage";
import type { PublicTechnician } from "../types";

export interface CompactRelatedTechniciansProps {
  technicians: PublicTechnician[];
  categoryName?: string | null,
  categorySlug?: string;
  categorySortOrder?: number;
  className?: string;
  maxItems?: number;
}

/**
 * كارت مدمج لعرض صنايعية آخرين بنفس المهنة في السايدبار وأسفل صفحة الموبايل
 */
export function CompactRelatedTechnicians({
  technicians,
  categoryName,
  categorySlug,
  className = "",
  maxItems = 4,
}: CompactRelatedTechniciansProps) {
  if (!technicians || technicians.length === 0) return null;

  const displayItems = technicians.slice(0, maxItems);
  const categoryHref = categorySlug ? `/categories/${categorySlug}` : "/categories";

  return (
    <div
      className={`rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-sm xl:p-5 ${className}`}
    >
      {/* رأس القسم */}
      <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Users className="size-4" aria-hidden="true" />
          </div>
          <h2 className="truncate text-sm font-bold text-foreground">
           {categoryName} آخرون
          </h2>
        </div>
        <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 font-mono text-xs font-bold text-accent">
          <span dir="ltr" className="tabular-nums">
            {technicians.length}
          </span>{" "}
          متاح
        </span>
      </div>

      {/* قائمة الصنايعية البدلاء */}
      <div className="flex flex-col gap-2">
        {displayItems.map((tech) => {
          const avatarSrc = buildAvatarUrl(tech.avatar_url);
          const firstLetter = tech.full_name ? tech.full_name.trim().charAt(0) : "ص";

          return (
            <Link
              key={tech.id}
              href={`/technicians/${tech.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 p-2.5 transition-all hover:border-accent/50 hover:bg-card hover:shadow-xs active:scale-[0.99]"
            >
              {/* الصورة والاسم والمنطقة */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-accent/10 border border-border/50">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt={tech.full_name}
                      fill
                      sizes="48px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-elevated font-bold text-sm text-foreground">
                      {firstLetter}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <h3 className="truncate text-xs font-bold text-foreground transition-colors group-hover:text-accent">
                      {tech.full_name}
                    </h3>
                    {tech.is_verified === true && (
                      <span
                        title="حساب موثق"
                        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-action text-on-action"
                      >
                        <ShieldCheck className="size-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tech.area_name}</span>
                  </div>
                </div>
              </div>

              {/* سهم الانتقال في RTL */}
              <ChevronLeft
                className="size-4 shrink-0 text-muted-foreground/60 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-accent"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>

      {/* رابط استعراض باقي التصنيف */}
      <div className="mt-3 pt-3 border-t border-border">
        <Link
          href={categoryHref}
          className="group/btn inline-flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-bold text-muted-foreground hover:text-accent transition-colors"
        >
          <span>عرض كل صنايعية {categoryName}</span>
          <ChevronLeft className="size-3.5 transition-transform duration-200 group-hover/btn:-translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
