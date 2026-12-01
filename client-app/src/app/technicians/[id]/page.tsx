import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicTechnicianById,
  getRelatedPublicTechnicians,
  TechnicianProfileView,
  TechnicianSidebar,
} from "@/features/technicians";
import {
  fetchTechnicianRatingBreakdown,
  fetchTechnicianReviews,
} from "@/features/reviews/queries";
import { getSearchFiltersData } from "@/features/search";
import { DEFAULT_OG_IMAGE } from "@/lib/constants";
import { buildAvatarUrl } from "@/lib/storage";
import {
  buildBreadcrumbJsonLd,
  buildTechnicianJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

interface TechnicianPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: TechnicianPageProps): Promise<Metadata> {
  const { id } = await params;
  const technician = await getPublicTechnicianById(id);

  if (!technician) {
    return {
      title: "فني غير موجود",
      robots: { index: false, follow: false },
    };
  }

  const roleTitle = technician.category_technician_title || technician.category_name;
  const title = `${technician.full_name} — ${roleTitle} من ${technician.area_name}`;
  const description =
    technician.bio ||
    `تواصل مباشرة مع ${technician.full_name}، ${roleTitle} ${technician.is_verified ? "المعتمد والموثق" : "المعتمد"} من منطقة ${technician.area_name} بالسويس.`;
  const ogImage = buildAvatarUrl(technician.avatar_url) || DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    alternates: { canonical: `/technicians/${id}` },
    openGraph: {
      title,
      description,
      url: `/technicians/${id}`,
      images: [
        {
          url: ogImage,
          alt: technician.full_name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function TechnicianDetailPage({
  params,
}: TechnicianPageProps) {
  const { id } = await params;
  const technician = await getPublicTechnicianById(id);

  if (!technician) {
    notFound();
  }

  const categorySlug =
    (technician as { category_slug?: string | null }).category_slug ??
    undefined;

  const [relatedTechnicians, initialReviews, ratingBreakdown, filtersData] =
    await Promise.all([
      getRelatedPublicTechnicians(
        technician.category_id,
        technician.id,
        4,
        categorySlug
      ).catch(() => []),
      fetchTechnicianReviews(technician.id).catch(() => []),
      fetchTechnicianRatingBreakdown(technician.id).catch(() => undefined),
      getSearchFiltersData().catch(() => ({ categories: [], areas: [] })),
    ]);

  const categorySortOrder =
    filtersData.categories.find((cat) => cat.id === technician.category_id)
      ?.sort_order ?? 0;

  const breadcrumbItems = [
    { name: "الرئيسية", path: "/" },
    categorySlug
      ? {
          name: technician.category_name,
          path: `/categories/${encodeURIComponent(categorySlug)}`,
        }
      : { name: "التصنيفات", path: "/categories" },
    { name: technician.full_name, path: `/technicians/${id}` },
  ];

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbItems);
  const technicianJsonLd = buildTechnicianJsonLd(technician, categorySlug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(technicianJsonLd) }}
      />
      <div className="w-full max-w-6xl mx-auto px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
          {/* العمود الرئيسي يميناً في RTL */}
          <div className="flex-1 min-w-0 w-full">
            <TechnicianProfileView
              technician={technician}
              relatedTechnicians={relatedTechnicians}
              initialReviews={initialReviews}
              ratingBreakdown={ratingBreakdown}
              categorySlug={categorySlug}
              categorySortOrder={categorySortOrder}
            />
          </div>

          {/* السايدبار الملتصق يساراً في RTL على الديسكتوب */}
          <TechnicianSidebar
            technician={technician}
            relatedTechnicians={relatedTechnicians}
            categorySlug={categorySlug}
            categorySortOrder={categorySortOrder}
          />
        </div>
      </div>
    </>
  );
}
