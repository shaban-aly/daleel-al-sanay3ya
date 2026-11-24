import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategoryBySlug,
  getCategoryTechnicians,
  getCategoryAvailableAreas,
  CategoryTechniciansView,
} from "@/features/categories";
import { APP_NAME } from "@/lib/constants";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ area?: string; q?: string; sort?: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: `التصنيف غير موجود — ${APP_NAME}`,
    };
  }

  return {
    title: `صنايعية ${category.name} في السويس — ${APP_NAME}`,
    description: `دليل فنيين وصنايعية ${category.name} الموثوقين بالبطاقة الشخصية في محافظة السويس. اتصال هاتفي ومراسلة واتساب مباشر بدون وسيط.`,
  };
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;

  const category = await getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const [technicians, availableAreas] = await Promise.all([
    getCategoryTechnicians({
      categoryId: category.id,
      categorySlug: category.slug,
      areaId: resolvedSearchParams.area,
      query: resolvedSearchParams.q,
    }),
    getCategoryAvailableAreas(category.id),
  ]);

  return (
    <CategoryTechniciansView
      category={category}
      technicians={technicians}
      availableAreas={availableAreas}
      selectedArea={resolvedSearchParams.area}
      searchQuery={resolvedSearchParams.q}
      selectedSort={resolvedSearchParams.sort}
    />
  );
}
