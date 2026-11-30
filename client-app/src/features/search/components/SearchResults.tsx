"use client";

import Link from "next/link";
import { Search, UserPlus, Wrench } from "lucide-react";
import type { PublicTechnician } from "@/features/technicians/types";
import { TechnicianCard } from "@/features/technicians/components";
import { Pagination } from "@/components/ui";
import { getCategoryIcon } from "@/features/categories/utils";
import { getTechnicianPortalUrl, ITEMS_PER_PAGE } from "@/lib/constants";
import type { SearchCategoryItem } from "../types";
import { buildSearchUrl } from "../utils";

interface SearchResultsProps {
  technicians: PublicTechnician[];
  categories: SearchCategoryItem[];
  query?: string;
  category?: string;
  area?: string;
  sort?: string;
  verifiedOnly?: boolean;
  currentPage?: number;
  resultLimit?: number;
}

export function SearchResults({
  technicians,
  categories,
  query = "",
  category = "",
  area = "",
  sort = "",
  verifiedOnly = false,
  currentPage = 1,
  resultLimit = 200,
}: SearchResultsProps) {
  const hasFilters = Boolean(query.trim() || category || area || verifiedOnly);
  const portalUrl = getTechnicianPortalUrl();
  const popularCategories = categories.slice(0, 8);

  const totalPages = Math.ceil(technicians.length / ITEMS_PER_PAGE);
  const safePage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const paginatedTechnicians = technicians.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  if (technicians.length === 0) {
    const requestParams = new URLSearchParams();
    if (category) requestParams.set("category", category);
    if (area) requestParams.set("area", area);
    if (query.trim()) requestParams.set("q", query.trim());
    const requestHref = requestParams.toString()
      ? `/request-technician?${requestParams.toString()}`
      : "/request-technician";

    return (
      <div className="space-y-8 mt-4">
        {/* حالة عدم وجود نتائج */}
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <Search className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-foreground sm:text-xl">
            لم نجد نتائج مطابقة
          </h2>
          <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {query.trim()
              ? `لم نجد صنايعي مطابقاً لـ «${query.trim()}» — جرّب كلمة أخرى، أو اطلب فني عبر المنصة مباشرة.`
              : hasFilters
              ? "لا توجد نتائج تطابق الفلاتر المحددة حالياً — جرّب اختيار حي أو تخصص آخر، أو اطلب فني عبر المنصة."
              : "جرّب كتابة اسم صنايعي أو تخصص أو منطقة."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={requestHref}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-action px-5 py-2.5 text-sm font-bold text-on-action transition-all hover:opacity-90 active:scale-[0.99]"
            >
              <Wrench className="size-4" strokeWidth={2} aria-hidden="true" />
              <span>اطلب فني عبر المنصة</span>
            </Link>
            {hasFilters && (
              <Link
                href="/search"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-on-accent transition-all hover:opacity-90 active:scale-[0.99]"
              >
                عرض كل الصنايعية (مسح الفلاتر)
              </Link>
            )}
          </div>
        </div>

        {/* التخصصات المقترحة للاستكشاف السريع */}
        {popularCategories.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              تخصصات شائعة في السويس
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              يمكنك استكشاف الفنيين المتاحين مباشرة من خلال هذه التخصصات:
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {popularCategories.map((cat) => {
                const Icon = getCategoryIcon(null, cat.slug, cat.name);
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-bold text-foreground transition-all hover:border-accent hover:bg-accent/5 active:scale-95 shadow-xs"
                  >
                    <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* بطاقة دعوة لإضافة صنايعي جديد */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent/5 p-6 text-center shadow-xs sm:flex-row sm:text-start">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
              <UserPlus className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground sm:text-lg">
                مش لاقي الصنايعي اللي بتدور عليه؟
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                ساعد أهالي السويس في إيجاد أفضل الحرفيين واقترح انضمام صنايعي للدليل مجاناً.
              </p>
            </div>
          </div>
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-xl bg-action px-5 py-2.5 text-sm font-bold text-on-action transition-all hover:opacity-90 active:scale-[0.99] sm:w-auto"
          >
            انضم كصنايعي جديد
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-6">
      <h2 className="sr-only">نتائج البحث</h2>
      {/* شريط عدد النتائج */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
        <p className="text-sm sm:text-base font-semibold text-muted-foreground">
          {hasFilters ? (
            <>
              عُثر على{" "}
              <span dir="ltr" className="font-bold text-foreground tabular-nums font-mono">
                {technicians.length}
              </span>{" "}
              {technicians.length === 1 ? "صنايعي معتمد" : "صنايعية معتمدين"}
            </>
          ) : (
            <>
              أبرز الصنايعية المعتمدين بالسويس (
              <span dir="ltr" className="font-bold text-foreground tabular-nums font-mono">
                {technicians.length}
              </span>
              )
            </>
          )}
        </p>
      </div>

      {technicians.length >= resultLimit && (
        <p className="rounded-xl border border-border bg-card/70 px-4 py-2.5 text-xs sm:text-sm text-muted-foreground">
          تُعرض أول{" "}
          <span dir="ltr" className="font-bold text-foreground tabular-nums font-mono">
            {resultLimit}
          </span>{" "}
          نتيجة مطابقة — جرّب تحديد التخصص أو الحي لتضييق نطاق البحث.
        </p>
      )}

      {/* شبكة كروت الصنايعية الموحدة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {paginatedTechnicians.map((tech, index) => (
          <TechnicianCard
            key={tech.id}
            technician={tech}
            priority={index < 3}
          />
        ))}
      </div>

      {/* باجنيشن الانتقال بين الصفحات */}
      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={technicians.length}
        pageSize={ITEMS_PER_PAGE}
        getPageHref={(targetPage) =>
          buildSearchUrl(
            { q: query, category, area, sort, verifiedOnly },
            { page: targetPage }
          )
        }
        scroll={true}
      />
    </div>
  );
}
