import type { Metadata } from "next";
import {
  getHomeStats,
  getHomeCategories,
  getHomeFeaturedTechnicians,
  HomeHero,
  HomeCategoriesSidebar,
  HomeCategoriesSection,
  HomeTechniciansSection,
  HomeContactSection,
} from "@/features/home";
import { APP_DESCRIPTION } from "@/lib/constants";

export const metadata: Metadata = {
  title: "الرئيسية — دليل صنايعية وفنيين السويس الموثوقين",
  description: APP_DESCRIPTION,
};

export default async function HomePage() {
  const [stats, categories, featuredTechnicians] = await Promise.all([
    getHomeStats(),
    getHomeCategories(24),
    getHomeFeaturedTechnicians(6),
  ]);

  return (
    <>
      {/* 1. قسم الهيرو الممتد مع صورة الخلفية المتجاوبة والبحث والإحصائيات */}
      <HomeHero stats={stats} />

      {/* 2. الأقسام الرئيسية محصورة بعرض max-w-6xl */}
      <div className="w-full max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-12 sm:space-y-16">
        {/* قسم الصنايعية والسايدبار على الديسكتوب / منفصلين على الموبايل */}
        <div className="flex flex-col lg:flex-row lg:gap-8 lg:items-start">
          {/* سايدبار التصنيفات على الديسكتوب فقط (يظهر يميناً في RTL) */}
          <HomeCategoriesSidebar categories={categories} />

          {/* المحتوى الرئيسي */}
          <div className="flex-1 min-w-0 w-full space-y-12">
            {/* سيكشن التصنيفات يظهر على الموبايل فقط */}
            <div className="lg:hidden">
              <HomeCategoriesSection categories={categories} />
            </div>

            {/* سيكشن الصنايعية الموثقين (يظهر على الموبايل والديسكتوب) */}
            <HomeTechniciansSection technicians={featuredTechnicians} />
          </div>
        </div>

        {/* قسم المساعدة والتواصل المباشر مع الإدارة */}
        <HomeContactSection />
      </div>
    </>
  );
}
