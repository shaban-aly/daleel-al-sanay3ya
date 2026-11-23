import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicTechnicianById,
  TechnicianProfileView,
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
      `تواصل مباشرة مع ${technician.full_name}، فني ${technician.category_name} المعتمد والموثق في ${technician.area_name}.`,
  };
}

export default async function TechnicianDetailPage({
  params,
}: TechnicianPageProps) {
  const { id } = await params;

  const [technician, categories] = await Promise.all([
    getPublicTechnicianById(id),
    getCategories(),
  ]);

  if (!technician) {
    notFound();
  }

  const categoryItem = categories.find((c) => c.id === technician.category_id);
  const categorySortOrder = categoryItem ? categoryItem.sort_order : 0;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-5 md:py-8">
      <TechnicianProfileView
        technician={technician}
        categorySortOrder={categorySortOrder}
      />
    </div>
  );
}
