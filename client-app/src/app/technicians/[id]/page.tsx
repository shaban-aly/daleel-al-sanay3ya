import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicTechnicianById,
  getRelatedPublicTechnicians,
  TechnicianProfileView,
  TechnicianSidebar,
} from "@/features/technicians";
import { getCategories } from "@/features/categories/queries";
import { APP_NAME } from "@/lib/constants";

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
      title: `فني غير موجود — ${APP_NAME}`,
    };
  }

  return {
    title: `${technician.full_name} (${technician.category_name} - ${technician.area_name}) — ${APP_NAME}`,
    description:
      technician.bio ||
      `تواصل مباشرة مع ${technician.full_name}، فني ${technician.category_name} المعتمد والموثق بالرقم القومي في منطقة ${technician.area_name} بالسويس.`,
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

  const [categories, relatedTechnicians] = await Promise.all([
    getCategories(),
    getRelatedPublicTechnicians(technician.category_id, technician.id, 4),
  ]);

  const categoryItem = categories.find((c) => c.id === technician.category_id);
  const categorySortOrder = categoryItem ? categoryItem.sort_order : 0;
  const categorySlug = categoryItem ? categoryItem.slug : undefined;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-4 sm:py-8">
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
        {/* العمود الرئيسي يميناً في RTL */}
        <div className="flex-1 min-w-0 w-full">
          <TechnicianProfileView
            technician={technician}
            relatedTechnicians={relatedTechnicians}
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
  );
}
