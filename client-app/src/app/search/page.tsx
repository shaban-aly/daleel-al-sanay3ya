import { Suspense } from "react";
import type { Metadata } from "next";
import {
  searchPublicTechnicians,
  getSearchFiltersData,
  SearchHeader,
  SearchSidebar,
  SearchFilters,
  SearchResults,
} from "@/features/search";

export const dynamic = "force-dynamic";

const SEARCH_RESULTS_LIMIT = 200;

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    area?: string;
    sort?: string;
    verified?: string;
    page?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const q = params.q?.trim();

  return {
    title: q ? `نتائج البحث عن «${q}»` : "البحث في دليل الصنايعية",
    description:
      "ابحث عن فني أو صنايعي معتمد في السويس بالاسم أو التخصص أو الحي وتواصل معه مباشرة عبر الهاتف وواتساب.",
    alternates: { canonical: "/search" },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const category = params.category?.trim() || "";
  const area = params.area?.trim() || "";
  const verifiedOnly = params.verified === "1";
  const currentSort =
    params.sort === "rating" || params.sort === "name" ? params.sort : "recent";

  // جلب الفنيين المطابقين للبحث وبيانات الفلاتر بالتوازي
  const [technicians, filtersData] = await Promise.all([
    searchPublicTechnicians({
      query: q,
      category,
      area,
      sort: currentSort,
      verifiedOnly,
      limit: SEARCH_RESULTS_LIMIT,
    }),
    getSearchFiltersData(),
  ]);

  return (
    <div className="min-h-screen">
      <SearchHeader
        initialQuery={q}
        category={category}
        area={area}
        sort={currentSort}
        verifiedOnly={verifiedOnly}
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
          {/* السايدبار الثابت على الشاشات الكبيرة */}
          <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 sticky top-24">
            <Suspense fallback={null}>
              <SearchSidebar
                categories={filtersData.categories}
                areas={filtersData.areas}
                currentQuery={q}
                currentCategory={category}
                currentArea={area}
                currentSort={currentSort}
                currentVerified={verifiedOnly}
              />
            </Suspense>
          </aside>

          {/* مساحة النتائج وفلاتر الموبايل */}
          <div className="flex-1 min-w-0">
            <Suspense fallback={null}>
              <SearchFilters
                categories={filtersData.categories}
                areas={filtersData.areas}
                currentQuery={q}
                currentCategory={category}
                currentArea={area}
                currentSort={currentSort}
                currentVerified={verifiedOnly}
              />
            </Suspense>

            <SearchResults
              technicians={technicians}
              categories={filtersData.categories}
              query={q}
              category={category}
              area={area}
              sort={currentSort}
              verifiedOnly={verifiedOnly}
              currentPage={Number(params.page) || 1}
              resultLimit={SEARCH_RESULTS_LIMIT}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
