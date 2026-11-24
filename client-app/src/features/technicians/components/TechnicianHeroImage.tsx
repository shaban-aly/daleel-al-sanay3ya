"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import { getCategoryIcon } from "@/features/categories/utils";
import { ImageViewer } from "./ImageViewer";

export interface TechnicianHeroImageProps {
  avatarUrl?: string | null;
  name: string;
  categoryName?: string;
  categorySortOrder?: number;
}

/**
 * هيرو صورة الصنايعي السينمائي مع دعم تكبير الصورة عند النقر أو بديل الأفاتار الفخم
 */
export function TechnicianHeroImage({
  avatarUrl,
  name,
  categoryName,
  categorySortOrder = 0,
}: TechnicianHeroImageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const hasImage = Boolean(avatarUrl && !imageError);
  const colorVar = getCategoryColorVar(categorySortOrder);
  const CategoryIcon = getCategoryIcon(undefined, undefined, categoryName);
  const firstLetter = name ? name.trim().charAt(0) : "ص";

  if (!hasImage) {
    return (
      <div
        className="relative flex h-44 sm:h-52 md:h-64 w-full items-center justify-center overflow-hidden select-none"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, var(${colorVar}) 12%, var(--card)), color-mix(in srgb, var(${colorVar}) 26%, var(--card)))`,
        }}
      >
        <CategoryIcon
          className="absolute -bottom-4 -end-4 size-36 sm:size-44 opacity-15 pointer-events-none"
          style={{ color: `var(${colorVar})` }}
          aria-hidden="true"
        />
        <div
          className="relative flex size-20 sm:size-24 items-center justify-center rounded-full shadow-md"
          style={{
            backgroundColor: `var(${colorVar})`,
            color: "var(--on-accent)",
          }}
        >
          <span className="text-3xl sm:text-4xl font-bold">
            {firstLetter}
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsOpen(true);
          }
        }}
        aria-label={`معاينة وتكبير صورة ${name}`}
        className="group relative flex h-64 sm:h-72 md:h-80 w-full cursor-pointer items-center justify-center overflow-hidden bg-elevated border-b border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent isolate select-none"
      >
        {/* خلفية سينمائية ضبابية من نفس الصورة */}
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarUrl!}
            alt=""
            className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-2xl filter"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-card/40 backdrop-blur-xs" />
        </div>

        {/* الصورة الرئيسية بإطار 4:3 مطابق لكروت الدليل والمحرر */}
        <div className="relative flex h-full aspect-4/3 items-center justify-center overflow-hidden shadow-2xl">
          <Image
            src={avatarUrl!}
            alt={name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover transition-transform duration-300 group-hover:scale-102"
            onError={() => setImageError(true)}
          />
          <div className="absolute inset-0 bg-transparent transition-colors duration-200 group-hover:bg-card/10" />
        </div>

        {/* شارة التكبير في الزاوية */}
        <div className="absolute bottom-3 start-3 z-10 flex items-center gap-1.5 rounded-xl border border-border/80 bg-card/90 px-3 py-1.5 text-xs font-semibold text-foreground shadow-md backdrop-blur-md transition-all duration-200 group-hover:bg-card sm:text-sm">
          <Maximize2 className="size-4" aria-hidden="true" />
          <span>اضغط لتكبير الصورة</span>
        </div>
      </div>

      <ImageViewer
        open={isOpen}
        onClose={() => setIsOpen(false)}
        src={avatarUrl!}
        title={name}
      />
    </>
  );
}
