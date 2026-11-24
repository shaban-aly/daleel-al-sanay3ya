"use client";

import {
  Search,
  MapPin,
  Users,
  LayoutGrid,
  ShieldCheck,
} from "lucide-react";
import { useSearchModal } from "@/features/search";
import type { HomeStats } from "../types";

export interface HomeHeroProps {
  stats: HomeStats;
}

export function HomeHero({ stats }: HomeHeroProps) {
  const { openSearch } = useSearchModal();

  return (
    <section className="relative overflow-hidden pt-6 pb-6 sm:pt-14 sm:pb-16 border-b border-border/60">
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

        {/* تدرج لوني زجاجي لضمان وضوح النصوص في الوضعين الفاتح والغامق */}
        <div className="absolute inset-0 bg-linear-to-b from-background/85 via-background/70 to-background" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-b from-transparent to-background" />
      </div>

      {/* المحتوى الرئيسي للهيرو */}
      <div className="relative mx-auto w-full max-w-5xl px-4 text-center">
        {/* كبسولة النشاط بالنبضة الخضراء */}
        <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-4 py-1.5 backdrop-blur-md shadow-xs mb-3 sm:mb-5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full bg-action opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-action" />
          </span>
          <span className="text-xs sm:text-sm font-bold text-foreground">
            صنايعية موثوقون ومعتمدون في السويس
          </span>
        </div>

        {/* العنوان الرئيسي */}
        <h1 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-extrabold text-foreground leading-tight">
          الصنايعي اللي محتاجه
          <br />
          <span className="text-accent">في السويس</span> في ثواني
        </h1>

        {/* النص التوضيحي */}
        <p className="mx-auto mt-2 sm:mt-4 max-w-xl text-sm sm:text-base text-foreground/90 leading-relaxed font-medium">
          سباك، كهربائي، نقاش، نجار أو تكييف ...
          <br className="hidden sm:inline" />
          ابحث عن التخصص وتواصل مباشرة بدون وسيط وبدون تسجيل حساب.
        </p>

        {/* شريط البحث الزجاجي الأنيق — يفتح نافذة البحث السريع الشاملة فوراً */}
        <div className="mx-auto mt-5 sm:mt-7 max-w-xl sm:max-w-2xl">
          <button
            type="button"
            onClick={() => openSearch()}
            aria-haspopup="dialog"
            aria-label="ابحث عن صنايعي، مهنة، أو منطقة في السويس"
            className="group flex min-h-12 sm:min-h-14 w-full items-center justify-between gap-1 sm:gap-2 rounded-full border border-border/80 bg-card/90 p-1 sm:p-1.5 shadow-[var(--card-shadow)] backdrop-blur-md transition-all hover:bg-card hover:border-accent hover:ring-2 hover:ring-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.99] cursor-pointer"
          >
            <div className="flex flex-1 items-center gap-2 ps-3 text-start min-w-0">
              <Search className="size-4 sm:size-5 text-muted-foreground group-hover:text-accent group-focus-visible:text-accent transition-colors shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm md:text-base font-medium text-muted-foreground truncate">
                ابحث باسم الصنايعي، المهنة، أو المنطقة...
              </span>
            </div>

            <div className="flex items-center gap-1 border-s border-border ps-2 pe-2 sm:ps-3 sm:pe-3 text-xs sm:text-sm font-bold text-foreground shrink-0 select-none">
              <MapPin className="size-3.5 sm:size-4 text-accent shrink-0" aria-hidden="true" />
              <span>السويس</span>
            </div>

            <div className="flex size-9 sm:size-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-xs transition-all group-hover:opacity-95 group-focus-visible:ring-2 group-focus-visible:ring-offset-1 group-focus-visible:ring-accent group-active:scale-95">
              <Search className="size-4 sm:size-5 stroke-[2.2]" aria-hidden="true" />
            </div>
          </button>
        </div>

        {/* كارت الإحصائيات الشفاف المتجاوب */}
        <div className="mx-auto mt-6 sm:mt-8 max-w-xl sm:max-w-2xl rounded-2xl border border-border/80 bg-card/80 p-3 sm:p-5 backdrop-blur-md shadow-[var(--card-shadow)]">
          <div className="grid grid-cols-3">
            <div className="flex flex-col items-center justify-center px-2 border-e border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="inline-flex size-6 sm:size-7 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent shadow-2xs">
                  <Users className="size-3.5 sm:size-4" aria-hidden="true" />
                </span>
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.technicians}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                صنايعي موثّق
              </span>
            </div>

            <div className="flex flex-col items-center justify-center px-2 border-e border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="inline-flex size-6 sm:size-7 shrink-0 items-center justify-center rounded-lg bg-action text-on-action shadow-2xs">
                  <LayoutGrid className="size-3.5 sm:size-4" aria-hidden="true" />
                </span>
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.categories}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                مهنة وتخصص
              </span>
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="inline-flex size-6 sm:size-7 shrink-0 items-center justify-center rounded-lg bg-warning text-on-warning shadow-2xs">
                  <MapPin className="size-3.5 sm:size-4" aria-hidden="true" />
                </span>
                <span dir="ltr" className="font-mono text-xl sm:text-2xl font-extrabold text-foreground tabular-nums">
                  +{stats.areas}
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-semibold">
                أحياء بالسويس
              </span>
            </div>
          </div>
        </div>

        {/* مميزات سريعة تحت الإحصائيات */}
        <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-foreground/80 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
            </span>
            <span>فنيون معتمدون وتم التحقق منهم</span>
          </div>
          <span className="hidden sm:inline text-border" aria-hidden="true">•</span>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            <span>اتصال وواتساب مباشر بدون وسيط</span>
          </div>
          <span className="hidden sm:inline text-border" aria-hidden="true">•</span>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-action" aria-hidden="true" />
            <span>مجاني 100% لعملاء السويس</span>
          </div>
        </div>
      </div>
    </section>
  );
}
