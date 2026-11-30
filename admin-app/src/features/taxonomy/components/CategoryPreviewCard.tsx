"use client";

import * as React from "react";
import { Eye, UserCheck, BookOpen, SlidersHorizontal } from "lucide-react";

export interface CategoryPreviewCardProps {
  name: string;
  technicianTitle: string;
  pluralTitle: string;
  shortName: string;
}

/**
 * مكون المعاينة الحية للمسميات السياقية للمهنة
 * يعرض للأدمن فوراً وبشكل تفاعلي كيف ستظهر المسميات في كروت الفنيين، عناوين الأقسام، وفلاتر الموبايل
 * مع تطبيق Fallback تلقائي إلى الاسم الأساسي للمهنة عند خلو الحقل المخصص.
 */
export const CategoryPreviewCard: React.FC<CategoryPreviewCardProps> = ({
  name,
  technicianTitle,
  pluralTitle,
  shortName,
}) => {
  const trimmedName = name.trim();
  const fallback = trimmedName || "المهنة";

  const displayedTechTitle = technicianTitle.trim() || fallback;
  const displayedPluralTitle = pluralTitle.trim() || fallback;
  const displayedShortName = shortName.trim() || fallback;

  const isTechCustom = Boolean(technicianTitle.trim());
  const isPluralCustom = Boolean(pluralTitle.trim());
  const isShortCustom = Boolean(shortName.trim());

  return (
    <div className="rounded-xl border border-border bg-elevated/70 p-3.5 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold text-foreground">
        <Eye className="size-4 text-accent shrink-0" aria-hidden="true" />
        <span>معاينة حية للمسميات في واجهات التطبيق</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-start">
        {/* 1. كارت الفني */}
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <UserCheck className="size-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>كارت الفني في الدليل</span>
          </div>
          <p className="text-xs font-bold text-foreground truncate">
            {displayedTechTitle} في مدينة نصر
          </p>
          <p className="text-[10px] text-muted-foreground">
            {isTechCustom ? "مسمى مخصص" : "تلقائي (اسم المهنة)"}
          </p>
        </div>

        {/* 2. عنوان صفحة التصنيف */}
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <BookOpen className="size-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>
              عنوان القسم (<span dir="ltr">SEO</span>)
            </span>
          </div>
          <p className="text-xs font-bold text-foreground truncate">
            دليل {displayedPluralTitle} في القاهرة
          </p>
          <p className="text-[10px] text-muted-foreground">
            {isPluralCustom ? "مسمى مخصص" : "تلقائي (اسم المهنة)"}
          </p>
        </div>

        {/* 3. زر الفلتر المختصر */}
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <SlidersHorizontal className="size-3.5 text-accent shrink-0" aria-hidden="true" />
            <span>أزرار فلاتر الموبايل</span>
          </div>
          <div className="pt-0.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-accent/15 text-accent border border-accent/20 truncate max-w-full">
              {displayedShortName}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {isShortCustom ? "مسمى مخصص" : "تلقائي (اسم المهنة)"}
          </p>
        </div>
      </div>
    </div>
  );
};
