import type { Metadata } from "next";
import { getCategoriesWithCounts, AllCategoriesGrid } from "@/features/categories";
import { getHomeStats } from "@/features/home";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";

const CATEGORIES_TITLE = "التصنيفات والمهن الحرفية بالسويس";
const CATEGORIES_DESCRIPTION =
  "تصفح جميع أقسام وتخصصات الحرفيين والصنايعية المعتمدين في محافظة السويس.";

export const metadata: Metadata = {
  title: CATEGORIES_TITLE,
  description: CATEGORIES_DESCRIPTION,
  alternates: { canonical: "/categories" },
  openGraph: {
    title: CATEGORIES_TITLE,
    description: CATEGORIES_DESCRIPTION,
    url: "/categories",
  },
  twitter: {
    card: "summary_large_image",
    title: CATEGORIES_TITLE,
    description: CATEGORIES_DESCRIPTION,
  },
};

export default async function CategoriesPage() {
  const [categories, stats] = await Promise.all([
    getCategoriesWithCounts(),
    getHomeStats(),
  ]);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "الرئيسية", path: "/" },
    { name: "التصنيفات", path: "/categories" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <AllCategoriesGrid categories={categories} stats={stats} />
    </>
  );
}
