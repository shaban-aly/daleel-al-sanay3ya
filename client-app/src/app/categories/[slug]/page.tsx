import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Briefcase, Users } from "lucide-react";
import {
  getCategoryBySlug,
  getTechniciansByCategory,
  getCategoryIcon,
} from "@/features/categories";
import { TechnicianCard } from "@/features/technicians";
import { APP_NAME } from "@/lib/constants";
import { getCategoryColorVar } from "@/lib/utils";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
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
    description: `دليل فنيين وصنايعية ${category.name} الموثوقين بالبطاقة في محافظة السويس. اتصال وواتساب مباشر بدون وسيط.`,
  };
}

export default async function CategoryDetailPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const technicians = await getTechniciansByCategory(category.id);
  const Icon = getCategoryIcon(category.icon, category.slug, category.name);
  const colorVar = getCategoryColorVar(category.sort_order);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* مسار التنقل وزر الرجوع */}
      <div className="space-y-3">
        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>العودة لكل التصنيفات</span>
        </Link>

        {/* رأس قسم التصنيف */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-[var(--radius-card)] bg-card border border-border p-4 sm:p-6 shadow-[var(--card-shadow)]">
          <div className="flex items-center gap-3.5">
            <div
              className="flex size-12 sm:size-14 shrink-0 items-center justify-center rounded-2xl shadow-xs"
              style={{
                backgroundColor: `var(${colorVar})`,
                color: "#ffffff",
              }}
            >
              <Icon className="size-6 sm:size-7" strokeWidth={2} aria-hidden="true" />
            </div>

            <div className="text-start">
              <h1 className="text-lg sm:text-2xl font-bold text-foreground">
                صنايعية {category.name} في السويس
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                تواصل مباشرة مع أفضل الفنيين الموثوقين بالبطاقة الشخصية
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl bg-elevated px-3 py-1.5 border border-border text-xs sm:text-sm font-semibold text-foreground self-start sm:self-auto">
            <Users className="size-4 text-accent" aria-hidden="true" />
            <span>
              <strong dir="ltr" className="tabular-nums font-mono font-bold">
                {technicians.length}
              </strong>{" "}
              صنايعي متاح
            </span>
          </div>
        </div>
      </div>

      {/* قائمة الفنيين */}
      {technicians.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {technicians.map((technician) => (
            <TechnicianCard
              key={technician.id}
              technician={technician}
              categorySortOrder={category.sort_order}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-card p-8 sm:p-12 text-center space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-elevated text-muted-foreground">
            <Briefcase className="size-6" aria-hidden="true" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            لا يوجد صنايعية مسجلين حالياً في تخصص {category.name}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            جاري إضافة فنيين جدد وتوثيقهم بالسويس قريباً. يمكنك تصفح باقي المهن والتخصصات المتاحة.
          </p>
          <div className="pt-2">
            <Link
              href="/categories"
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
            >
              استعراض باقي التخصصات
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
