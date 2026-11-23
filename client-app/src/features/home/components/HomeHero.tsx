"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  Users,
  LayoutGrid,
  CheckCircle2,
  Clock,
  ShieldCheck,
  X,
} from "lucide-react";
import type { HomeStats } from "../types";

export interface HomeHeroProps {
  stats: HomeStats;
}

export function HomeHero({ stats }: HomeHeroProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/categories?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/categories");
    }
  };

  return (
    <section className="relative overflow-hidden pt-6 pb-12 sm:pt-14 sm:pb-16 border-b border-border/60">
      {/* صورة الخلفية الحقيقية مع طبقة التعتيم الزجاجية المتكيفة */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <picture>
          <source media="(max-width: 767px)" srcSet="/hero-images/hero_mobile.webp" />
          <source media="(min-width: 768px)" srcSet="/hero-images/hero_desktop.webp" />
          <img
            src="/hero-images/hero_mobile.webp"
            alt="فني صيانة أثناء العمل بالسويس"
            fetchPriority="high"
            decoding="sync"
            className="h-full w-full object-cover object-center"
          />
        </picture>

        {/* تدرج لوني زجاجي لضمان وضوح النصوص بدون كلاسات dark يدوية */}
        <div className="absolute inset-0 bg-linear-to-b from-background/75 via-background/65 to-background" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-transparent to-background" />
      </div>

      {/* المحتوى الرئيسي للهيرو */}
      <div className="relative mx-auto w-full max-w-5xl px-4 text-center">
        {/* كبسولة النشاط بالنبضة الخضراء */}
        <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-4 py-1.5 backdrop-blur-md shadow-xs mb-3 sm:mb-5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-action opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-action" />
          </span>
          <span className="text-xs sm:text-sm font-bold text-foreground">
            صنايعية موثوقون بالبطاقة في السويس
          </span>
        </div>

        {/* العنوان الرئيسي */}
        <h1 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-extrabold text-foreground leading-tight tracking-tight">
          الصنايعي اللي محتاجه
          <br />
          <span className="text-accent">في السويس</span> خلال ثواني
        </h1>

        {/* النص التوضيحي */}
        <p className="mx-auto mt-2 sm:mt-4 max-w-xl text-sm sm:text-base text-foreground/90 leading-relaxed font-medium">
          سباك، كهربائي، نقاش، نجار أو تكييف ...
          <br className="hidden sm:inline" />
          ابحث عن التخصص وتواصل مباشرة بدون وسيط وبدون تسجيل حساب.
        </p>

        {/* شريط البحث الزجاجي الأنيق */}
        <div className="mx-auto mt-5 sm:mt-7 max-w-xl sm:max-w-2xl">
          <form
            onSubmit={handleSearch}
            className="group flex min-h-12 sm:min-h-14 w-full items-center justify-between gap-1 sm:gap-2 rounded-full border border-border/80 bg-card/85 p-1 sm:p-1.5 shadow-[var(--card-shadow)] backdrop-blur-md transition-all hover:bg-card hover:ring-2 hover:ring-accent"
          >
            <label htmlFor="hero-search" className="sr-only">
              ابحث باسم الصنايعي أو المهنة
            </label>

            <Search className="size-5 text-muted-foreground ms-3 shrink-0" aria-hidden="true" />

            <input
              id="hero-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الصنايعي، المهنة، أو المنطقة..."
              className="flex-1 bg-transparent px-2 text-xs sm:text-sm md:text-base text-foreground placeholder:text-muted-foreground focus:outline-none min-w-0"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}

            <div className="flex items-center gap-1 border-s border-border ps-2 pe-2 sm:ps-3 sm:pe-3 text-xs sm:text-sm font-bold text-foreground shrink-0 select-none">
              <MapPin className="size-3.5 sm:size-4 text-accent shrink-0" aria-hidden="true" />
              <span>السويس</span>
            </div>

            <button
              type="submit"
              aria-label="تنفيذ البحث"
              className="flex size-9 sm:size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-xs transition-all hover:opacity-90 active:scale-95 cursor-pointer"
            >
              <Search className="size-4 sm:size-5" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* كارت الإحصائيات الشفاف المتجاوب */}
        <div className="mx-auto mt-6 sm:mt-8 max-w-xl sm:max-w-2xl rounded-2xl border border-border/70 bg-card/70 p-3 sm:p-5 backdrop-blur-md shadow-[var(--card-shadow)]">
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-border">
            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-1.5 text-accent mb-1">
                <Users className="size-4 sm:size-5 shrink-0" aria-hidden="true" />
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.technicians}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                صنايعي موثّق
              </span>
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-1.5 text-action mb-1">
                <LayoutGrid className="size-4 sm:size-5 shrink-0" aria-hidden="true" />
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.categories}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                تخصص ومهنة
              </span>
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-1.5 text-accent mb-1">
                <MapPin className="size-4 sm:size-5 shrink-0" aria-hidden="true" />
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.areas}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                منطقة بالسويس
              </span>
            </div>
          </div>
        </div>

        {/* شريط الثقة (Trust Strip) */}
        <div className="mx-auto mt-5 flex max-w-xl sm:max-w-2xl flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold text-foreground/90">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-action shrink-0" aria-hidden="true" />
            <span>خدمة مجانية 100%</span>
          </div>
          <span className="text-muted-foreground opacity-60" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5">
            <Clock className="size-4 text-accent shrink-0" aria-hidden="true" />
            <span>تواصل فوري مباشر</span>
          </div>
          <span className="text-muted-foreground opacity-60" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-action shrink-0" aria-hidden="true" />
            <span>فنيون موثوقون بالبطاقة</span>
          </div>
        </div>
      </div>
    </section>
  );
}
