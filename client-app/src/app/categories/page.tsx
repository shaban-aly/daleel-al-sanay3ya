import type { Metadata } from "next";
import { getCategoriesWithCounts, AllCategoriesGrid } from "@/features/categories";
import { getHomeStats } from "@/features/home";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `التصنيفات والمهن الحرفية بالسويس — ${APP_NAME}`,
  description:
    "تصفح جميع التخصصات والمهن الحرفية المتاحة في محافظة السويس وتواصل مباشرة مع أمهر الفنيين المعتمدين والموثقين بالرقم القومي.",
};

export default async function CategoriesPage() {
  const [categories, stats] = await Promise.all([
    getCategoriesWithCounts(),
    getHomeStats(),
  ]);

  return <AllCategoriesGrid categories={categories} stats={stats} />;
}
