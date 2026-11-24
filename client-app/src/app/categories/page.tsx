import type { Metadata } from "next";
import { getCategoriesWithCounts, AllCategoriesGrid } from "@/features/categories";
import { getHomeStats } from "@/features/home";

export const metadata: Metadata = {
  title: "التصنيفات والمهن الحرفية بالسويس",
  description:
    "تصفح جميع أقسام وتخصصات الحرفيين والصنايعية المعتمدين والموثوقين في محافظة السويس.",
};

export default async function CategoriesPage() {
  const [categories, stats] = await Promise.all([
    getCategoriesWithCounts(),
    getHomeStats(),
  ]);

  return <AllCategoriesGrid categories={categories} stats={stats} />;
}
