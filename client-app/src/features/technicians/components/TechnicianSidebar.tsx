import type { PublicTechnician } from "../types";
import { TechnicianContactCard } from "./TechnicianContactCard";
import { CompactRelatedTechnicians } from "./CompactRelatedTechnicians";

export interface TechnicianSidebarProps {
  technician: PublicTechnician;
  relatedTechnicians: PublicTechnician[];
  categorySlug?: string;
  categorySortOrder?: number;
  className?: string;
}

/**
 * السايدبار الملتصق للديسكتوب يجمع كارت الاتصال وكارت الصنايعية المشابهين
 */
export function TechnicianSidebar({
  technician,
  relatedTechnicians,
  categorySlug,
  categorySortOrder = 0,
  className = "",
}: TechnicianSidebarProps) {
  return (
    <aside
      aria-label="خيارات التواصل والصناع المشابهين"
      className={`hidden lg:flex flex-col gap-5 w-full lg:w-80 xl:w-92 shrink-0 sticky top-24 self-start ${className}`}
    >
      {/* 1. كارت الاتصال والتواصل المباشر الملتصق */}
      <TechnicianContactCard
        technician={technician}
        categorySlug={categorySlug}
      />

      {/* 2. كارت الصنايعية المشابهين بنفس التخصص */}
      <CompactRelatedTechnicians
        technicians={relatedTechnicians}
        categoryName={technician.category_plural_title}
        categorySlug={categorySlug}
        categorySortOrder={categorySortOrder}
        maxItems={4}
      />
    </aside>
  );
}
