import {
  getHomeStats,
  getHomeCategories,
  getHomeFeaturedTechnicians,
  HomeHero,
  HomeCategoriesSection,
  HomeTechniciansSection,
  HomeContactSection,
} from "@/features/home";

export default async function HomePage() {
  const [stats, categories, featuredTechnicians] = await Promise.all([
    getHomeStats(),
    getHomeCategories(12),
    getHomeFeaturedTechnicians(6),
  ]);

  return (
    <>
      {/* 1. قسم الهيرو الممتد مع صورة الخلفية المتجاوبة والبحث والإحصائيات */}
      <HomeHero stats={stats} />

      {/* 2. الأقسام الرئيسية محصورة بعرض max-w-5xl */}
      <div className="w-full max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-12 sm:space-y-16">
        {/* قسم استعراض التصنيفات والمهن */}
        <HomeCategoriesSection categories={categories} />

        {/* قسم أحدث الصنايعية الموثقين */}
        <HomeTechniciansSection technicians={featuredTechnicians} />

        {/* قسم المساعدة والتواصل المباشر مع الإدارة */}
        <HomeContactSection />
      </div>
    </>
  );
}
