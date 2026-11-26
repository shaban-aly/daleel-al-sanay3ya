"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Search, X, RotateCcw, SlidersHorizontal, ChevronDown, Wrench } from "lucide-react";
import { TechnicianCard } from "@/features/technicians";
import { Pagination } from "@/components/ui";
import { ITEMS_PER_PAGE } from "@/lib/constants";
import type { Category } from "../types";
import { buildCategoryFilterUrl } from "../utils";
import type { PublicTechnician } from "@/features/technicians/types";
import { CategoryEmptyState } from "./CategoryEmptyState";
import { CategoryFiltersModal } from "./CategoryFiltersModal";
import { CategoryHeroHeader } from "./CategoryHeroHeader";
import { CategoryVerifiedToggle } from "./CategoryVerifiedToggle";

export interface CategoryTechniciansViewProps {
  category: Category;
  technicians: PublicTechnician[];
  availableAreas: { id: string; name: string }[];
  selectedArea?: string;
  searchQuery?: string;
  selectedSort?: string;
  verifiedOnly?: boolean;
  currentPage?: number;
}

export function CategoryTechniciansView({
  category,
  technicians,
  availableAreas,
  selectedArea,
  searchQuery,
  selectedSort,
  verifiedOnly = false,
  currentPage = 1,
}: CategoryTechniciansViewProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const activeArea = selectedArea && selectedArea !== "all" ? selectedArea : null;
  const activeQuery = searchQuery && searchQuery.trim().length > 0 ? searchQuery.trim() : null;
  const activeSort = selectedSort === "rating" ? "rating" : "recent";
  const isFiltered = Boolean(activeArea || activeQuery || verifiedOnly || activeSort !== "recent");
  const activeFilterCount = (activeArea ? 1 : 0) + (verifiedOnly ? 1 : 0) + (activeSort !== "recent" ? 1 : 0);

  const displayTechnicians = technicians;

  const totalPages = Math.ceil(displayTechnicians.length / ITEMS_PER_PAGE);
  const safePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const paginatedTechnicians = useMemo(() => {
    return displayTechnicians.slice(
      (safePage - 1) * ITEMS_PER_PAGE,
      safePage * ITEMS_PER_PAGE
    );
  }, [displayTechnicians, safePage]);

  const buildFilterUrl = (
    areaId: string | null,
    sort?: string,
    query?: string | null,
    page?: number,
    nextVerified?: boolean
  ) =>
    buildCategoryFilterUrl(category.slug, {
      areaId,
      sort: sort !== undefined ? sort : activeSort,
      query: query !== undefined ? query : activeQuery,
      verifiedOnly: nextVerified !== undefined ? nextVerified : verifiedOnly,
      page,
    });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <CategoryHeroHeader
        category={category}
        technicianCount={displayTechnicians.length}
      />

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
            {verifiedOnly && <input type="hidden" name="verified" value="1" />}
            {activeSort !== "recent" && <input type="hidden" name="sort" value={activeSort} />}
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

          <CategoryVerifiedToggle
            checked={verifiedOnly}
            href={buildFilterUrl(activeArea, activeSort, activeQuery, undefined, !verifiedOnly)}
            compact
          />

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

          <div className="flex items-center gap-2">
            <CategoryVerifiedToggle
              checked={verifiedOnly}
              href={buildFilterUrl(activeArea, activeSort, activeQuery, undefined, !verifiedOnly)}
            />

            <div className="flex items-center gap-1 rounded-xl border border-border bg-card/60 p-1">
              <span className="ps-2 pe-1 text-xs font-bold text-muted-foreground">ترتيب:</span>
              {[
                { value: "recent", label: "الأحدث أولاً" },
                { value: "rating", label: "الأعلى تقييماً" },
              ].map((opt) => (
                <Link key={opt.value} href={buildFilterUrl(activeArea, opt.value)} scroll={false} className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${activeSort === opt.value ? "bg-accent text-on-accent shadow-2xs" : "text-muted-foreground hover:text-foreground"}`}>
                  {opt.label}
                </Link>
              ))}
            </div>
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
            pageSize={ITEMS_PER_PAGE}
            getPageHref={(p) => buildFilterUrl(activeArea, activeSort, activeQuery, p)}
            scroll={true}
          />

          {/* دعوة لطلب فني عبر المنصة أسفل القائمة */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-card p-5 text-center sm:text-start shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <Wrench className="size-5" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">
                  محتاج مساعدة في الوصول لفني {category.name} متاح؟
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  سجّل طلبك عبر المنصة وسيساعدك فريقنا في الوصول لفني مناسب في منطقتك.
                </p>
              </div>
            </div>
            <Link
              href={`/request-technician?category=${encodeURIComponent(category.slug)}${activeArea ? `&area=${encodeURIComponent(activeArea)}` : ""}`}
              className="inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-on-accent transition-opacity hover:opacity-90"
            >
              اطلب فني عبر المنصة
            </Link>
          </div>
        </>
      ) : (
        /* 5. حالة الفراغ */
        <CategoryEmptyState
          categoryName={category.name}
          categorySlug={category.slug}
          activeArea={activeArea}
          isFiltered={isFiltered}
        />
      )}

      {/* نافذة الفلاتر السفلية للموبايل */}
      <CategoryFiltersModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        availableAreas={availableAreas}
        selectedArea={activeArea || ""}
        selectedSort={activeSort}
        verifiedOnly={verifiedOnly}
        totalCount={displayTechnicians.length}
        onApply={(area, sort, nextVerified) =>
          router.push(buildFilterUrl(area, sort, activeQuery, undefined, nextVerified), { scroll: false })
        }
      />
    </div>
  );
}
