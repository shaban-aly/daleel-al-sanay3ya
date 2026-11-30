import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategoryBySlug,
  getCategoryTechnicians,
  getCategoryAvailableAreas,
  CategoryTechniciansView,
} from "@/features/categories";
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ area?: string; q?: string; sort?: string; verified?: string; page?: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "التصنيف غير موجود",
      robots: { index: false, follow: false },
    };
  }

  const pageTitle = category.plural_title
    ? `${category.plural_title} في السويس`
    : `صنايعية ${category.name} في السويس`;
  const description = `دليل ${category.plural_title || `صنايعية ${category.name}`} المعتمدين في محافظة السويس. اتصال هاتفي ومراسلة واتساب مباشر بدون وسيط.`;
  const canonicalPath = `/categories/${encodeURIComponent(category.slug)}`;

  return {
    title: pageTitle,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: pageTitle,
      description,
      url: canonicalPath,
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
    },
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

  const selectedSort =
    resolvedSearchParams.sort === "rating" ? "rating" : "recent";
  const verifiedOnly = resolvedSearchParams.verified === "1";

  const [technicians, availableAreas] = await Promise.all([
    getCategoryTechnicians({
      categoryId: category.id,
      categorySlug: category.slug,
      areaId: resolvedSearchParams.area,
      query: resolvedSearchParams.q,
      sort: selectedSort,
      verifiedOnly,
    }),
    getCategoryAvailableAreas(category.id, category.slug),
  ]);

  const categoryPath = `/categories/${encodeURIComponent(category.slug)}`;
  const pageTitle = category.plural_title
    ? `${category.plural_title} في السويس`
    : `صنايعية ${category.name} في السويس`;
  const pageDescription = `دليل ${category.plural_title || `صنايعية ${category.name}`} المعتمدين في محافظة السويس. اتصال هاتفي ومراسلة واتساب مباشر بدون وسيط.`;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "الرئيسية", path: "/" },
    { name: "التصنيفات", path: "/categories" },
    { name: category.name, path: categoryPath },
  ]);

  const collectionJsonLd = buildCollectionJsonLd({
    name: pageTitle,
    description: pageDescription,
    path: categoryPath,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd) }}
      />
      <CategoryTechniciansView
        category={category}
        technicians={technicians}
        availableAreas={availableAreas}
        selectedArea={resolvedSearchParams.area}
        searchQuery={resolvedSearchParams.q}
        selectedSort={resolvedSearchParams.sort}
        verifiedOnly={verifiedOnly}
        currentPage={Number(resolvedSearchParams.page) || 1}
      />
    </>
  );
}
