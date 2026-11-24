"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Users, MapPin, Search, X, RotateCcw, SlidersHorizontal, ChevronDown } from "lucide-react";
import { TechnicianCard } from "@/features/technicians";
import { Pagination } from "@/components/ui";
import { getCategoryColorVar } from "@/lib/utils";
import { getCategoryIcon } from "../utils";
import type { Category } from "../types";
import type { PublicTechnician } from "@/features/technicians/types";
import { CategoryFiltersModal } from "./CategoryFiltersModal";

export interface CategoryTechniciansViewProps {
  category: Category;
  technicians: PublicTechnician[];
  availableAreas: { id: string; name: string }[];
  selectedArea?: string;
  searchQuery?: string;
  selectedSort?: string;
  currentPage?: number;
}

const PAGE_SIZE = 12;

export function CategoryTechniciansView({
  category,
  technicians,
  availableAreas,
  selectedArea,
  searchQuery,
  selectedSort,
  currentPage = 1,
}: CategoryTechniciansViewProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const Icon = getCategoryIcon(category.icon, category.slug, category.name);
  const colorVar = getCategoryColorVar(category.sort_order);

  const activeArea = selectedArea && selectedArea !== "all" ? selectedArea : null;
  const activeQuery = searchQuery && searchQuery.trim().length > 0 ? searchQuery.trim() : null;
  const activeSort = selectedSort === "recent" ? "recent" : "verified";
  const isFiltered = Boolean(activeArea || activeQuery || activeSort !== "verified");
  const activeFilterCount = (activeArea ? 1 : 0) + (activeSort !== "verified" ? 1 : 0);

  const displayTechnicians = useMemo(() => {
    if (activeSort === "recent") {
      return [...technicians].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return technicians;
  }, [technicians, activeSort]);

  const totalPages = Math.ceil(displayTechnicians.length / PAGE_SIZE);
  const safePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const paginatedTechnicians = useMemo(() => {
    return displayTechnicians.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  }, [displayTechnicians, safePage]);

  const buildFilterUrl = (areaId: string | null, sort?: string, query?: string | null, page?: number) => {
    const params = new URLSearchParams();
    if (areaId && areaId !== "all") params.set("area", areaId);
    const targetQuery =
      query !== undefined
        ? query && query.trim().length > 0
          ? query.trim()
          : null
        : activeQuery;
    if (targetQuery) params.set("q", targetQuery);
    const finalSort = sort !== undefined ? sort : activeSort;
    if (finalSort && finalSort !== "verified") params.set("sort", finalSort);
    if (page && page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/categories/${category.slug}?${qs}` : `/categories/${category.slug}`;
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* 1. مسار التنقل وزر الرجوع */}
      <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors group">
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>الرئيسية</span>
        </Link>
        <span className="text-border" aria-hidden="true">/</span>
        <Link href="/categories" className="hover:text-foreground transition-colors">التصنيفات والمهن</Link>
        <span className="text-border" aria-hidden="true">/</span>
        <span className="text-foreground">{category.name}</span>
      </nav>

      {/* 2. رأس قسم التصنيف (Hero Banner) */}
      <section aria-label={`تخصص ${category.name}`} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-[var(--radius-card)] bg-card border border-border p-4 sm:p-6 shadow-[var(--card-shadow)]">
        <div className="flex items-center gap-3.5">
          <div
            className="flex size-12 sm:size-14 shrink-0 items-center justify-center rounded-2xl shadow-2xs"
            style={{ backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`, color: `var(${colorVar})` }}
          >
            <Icon className="size-6 sm:size-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="text-start">
            <h1 className="text-lg sm:text-2xl font-bold text-foreground">
              {category.plural_title ? `${category.plural_title} في السويس` : `صنايعية ${category.name} في السويس`}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">تواصل مباشرة مع أمهر الفنيين المعتمدين والموثقين بالسويس</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-elevated px-3.5 py-2 border border-border text-xs sm:text-sm font-semibold text-foreground self-start sm:self-auto shrink-0 shadow-2xs">
          <Users className="size-4 text-accent" aria-hidden="true" />
          <span><strong dir="ltr" className="tabular-nums font-mono font-bold">{displayTechnicians.length}</strong> صنايعي متاح</span>
        </div>
      </section>

      {/* 3. شريط الفلاتر والبحث (URL-driven) */}
      <section aria-label="خيارات التصفية والبحث" className="rounded-[var(--radius-card)] bg-card border border-border p-3.5 sm:p-4 shadow-2xs space-y-3">
        {/* صف البحث السريع */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <form
            method="GET"
            action={`/categories/${category.slug}`}
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const q = (formData.get("q") as string) || "";
              router.push(buildFilterUrl(activeArea, undefined, q), { scroll: false });
            }}
            className="relative flex-1"
          >
            {activeArea && <input type="hidden" name="area" value={activeArea} />}
            {activeSort !== "verified" && <input type="hidden" name="sort" value={activeSort} />}
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={activeQuery || ""}
              placeholder={`ابحث بالاسم عن ${category.technician_title || `فني ${category.name}`}...`}
              className="w-full min-h-12 rounded-xl border border-border bg-background ps-9 pe-11 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
            />
            {activeQuery && (
              <Link href={buildFilterUrl(activeArea, undefined, null)} scroll={false} className="absolute end-1.5 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-elevated transition-colors before:absolute before:-inset-1.5 before:content-['']" aria-label="إلغاء البحث">
                <X className="size-3.5" aria-hidden="true" />
              </Link>
            )}
          </form>

          {isFiltered && (
            <Link href={`/categories/${category.slug}`} scroll={false} className="inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-elevated px-3 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-accent transition-colors shrink-0">
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>إعادة ضبط</span>
            </Link>
          )}
        </div>

        {/* فلاتر الموبايل: زر ترتيب/تصفية + كبسولات مناطق أفقية */}
        <div className="flex items-center gap-2 sm:hidden pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            aria-label="خيارات الترتيب والتصفية"
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground shadow-2xs transition-colors hover:border-accent cursor-pointer"
          >
            <SlidersHorizontal className="size-3.5 text-accent" aria-hidden="true" />
            <span>ترتيب</span>
            {activeFilterCount > 0 && (
              <span dir="ltr" className="flex size-5 min-w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-on-accent tabular-nums font-mono">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className="size-3 text-muted-foreground" aria-hidden="true" />
          </button>

          <div role="region" aria-label="تصفية سريعة حسب المنطقة" className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Link
              href={buildFilterUrl(null)}
              scroll={false}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.98] ${!activeArea ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-card text-foreground hover:border-accent"}`}
            >
              الكل
            </Link>
            {availableAreas.map((area) => (
              <Link
                key={area.id}
                href={buildFilterUrl(area.id)}
                scroll={false}
                className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border px-3 text-xs font-bold transition-all active:scale-[0.98] ${activeArea === area.id ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-card text-foreground hover:border-accent"}`}
              >
                {area.name}
              </Link>
            ))}
          </div>
        </div>

        {/* فلاتر الديسكتوب والتابلت */}
        <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 pt-2 border-t border-border">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground shrink-0">
              <MapPin className="size-3.5" aria-hidden="true" />
              <span>المنطقة:</span>
            </span>
            <Link
              href={buildFilterUrl(null)}
              scroll={false}
              className={`inline-flex min-h-8 shrink-0 items-center justify-center rounded-full border px-3.5 text-xs font-bold transition-all active:scale-[0.98] ${!activeArea ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-card text-foreground hover:border-accent"}`}
            >
              كل المناطق
            </Link>
            {availableAreas.map((area) => (
              <Link
                key={area.id}
                href={buildFilterUrl(area.id)}
                scroll={false}
                className={`inline-flex min-h-8 shrink-0 items-center justify-center rounded-full border px-3.5 text-xs font-bold transition-all active:scale-[0.98] ${activeArea === area.id ? "border-accent bg-accent text-on-accent shadow-2xs" : "border-border bg-card text-foreground hover:border-accent"}`}
              >
                {area.name}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-card/60 p-1">
            <span className="ps-2 pe-1 text-xs font-bold text-muted-foreground">ترتيب:</span>
            {[
              { value: "verified", label: "الموثّقون أولاً" },
              { value: "recent", label: "الأحدث أولاً" },
            ].map((opt) => (
              <Link
                key={opt.value}
                href={buildFilterUrl(activeArea, opt.value)}
                scroll={false}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activeSort === opt.value ? "bg-accent text-on-accent shadow-2xs" : "text-muted-foreground hover:text-foreground"}`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. شبكة كروت الصنايعية */}
      {displayTechnicians.length > 0 ? (
        <>
          <section aria-label={`قائمة صنايعية ${category.name}`} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            <h2 className="sr-only">قائمة فنيي {category.name}</h2>
            {paginatedTechnicians.map((technician, idx) => (
              <TechnicianCard key={technician.id} technician={technician} categorySortOrder={category.sort_order} priority={idx < 3} />
            ))}
          </section>

          {/* باجنيشن الانتقال بين الصفحات */}
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={displayTechnicians.length}
            pageSize={PAGE_SIZE}
            getPageHref={(p) => buildFilterUrl(activeArea, activeSort, activeQuery, p)}
            scroll={true}
          />
        </>
      ) : (
        /* 5. حالة الفراغ */
        <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-card p-8 sm:p-12 text-center space-y-3 shadow-2xs">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-elevated text-muted-foreground">
            <Briefcase className="size-6" aria-hidden="true" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-foreground">
            {isFiltered ? `لا يوجد صنايعية يطابقون خيارات البحث المحددة في تخصص ${category.name}` : `لا يوجد صنايعية مسجلين حالياً في تخصص ${category.name}`}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {isFiltered ? "يمكنك تغيير اسم البحث أو اختيار «كل المناطق» لعرض جميع الفنيين المتاحين." : "جاري إضافة فنيين جدد وتوثيقهم بالسويس قريباً."}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {isFiltered ? (
              <Link href={`/categories/${category.slug}`} scroll={false} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity">
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>إعادة ضبط الفلاتر</span>
              </Link>
            ) : (
              <Link href="/categories" className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity">
                <span>تصفح باقي التخصصات والمهن</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* نافذة الفلاتر السفلية للموبايل */}
      <CategoryFiltersModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        availableAreas={availableAreas}
        selectedArea={activeArea || ""}
        selectedSort={activeSort}
        totalCount={displayTechnicians.length}
        onApply={(area, sort) => router.push(buildFilterUrl(area, sort), { scroll: false })}
      />
    </div>
  );
}
