"use client";

import Link from "next/link";
import { Search, UserPlus, Wrench } from "lucide-react";
import { getCategoryIcon } from "@/features/categories/utils";
import { getCategoryColorVar } from "@/lib/utils";
import { getTechnicianPortalUrl } from "@/lib/constants";

export interface QuickCategory {
  slug: string;
  name: string;
  sortOrder: number;
}

export interface SearchEmptyStateProps {
  query: string;
  quickCategories: QuickCategory[];
  onSubmit: (targetQuery?: string) => void;
  onClear: () => void;
  onSelectCategory: (name: string) => void;
  onClose: () => void;
}

export function SearchEmptyState({
  query,
  quickCategories,
  onSubmit,
  onClear,
  onSelectCategory,
  onClose,
}: SearchEmptyStateProps) {
  const portalUrl = getTechnicianPortalUrl();

  return (
    <div className="py-6 text-center space-y-4">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Search className="size-6" aria-hidden="true" />
      </div>

      <div>
        <p className="text-base font-bold text-foreground">
          لم نجد نتائج سريعة لـ «{query.trim()}»
        </p>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          جرّب البحث بكلمة مختلفة، أو اختر تخصصاً من المقترحات أدناه.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSubmit()}
          className="w-full sm:w-auto min-h-10 px-4 rounded-xl bg-accent text-on-accent text-xs sm:text-sm font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
        >
          البحث الشامل لـ «{query.trim()}»
        </button>
        <button
          type="button"
          onClick={onClear}
          className="w-full sm:w-auto min-h-10 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
        >
          مسح كلمة البحث
        </button>
      </div>

      {/* التخصصات الأكثر طلباً */}
      <div className="pt-2 text-start">
        <p className="mb-2.5 text-xs font-bold text-muted-foreground">
          التخصصات الأكثر طلباً في السويس
        </p>
        <div className="flex flex-wrap gap-2">
          {quickCategories.map((cat) => {
            const Icon = getCategoryIcon(undefined, cat.slug, cat.name);
            const colorVar = getCategoryColorVar(cat.sortOrder);
            return (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                onClick={() => onSelectCategory(cat.name)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground transition-all hover:border-accent hover:bg-accent/5 active:scale-95 shadow-2xs"
              >
                <span
                  className="flex size-6 items-center justify-center rounded-md"
                  style={{
                    backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
                    color: `var(${colorVar})`,
                  }}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* اقتراح طلب فني عبر المنصة أو إضافة فني جديد */}
      <div className="pt-2 space-y-2.5 text-center">
        <Link
          href={
            query.trim()
              ? `/request-technician?q=${encodeURIComponent(query.trim())}`
              : "/request-technician"
          }
          onClick={onClose}
          className="inline-flex min-h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-action px-4 py-2 text-xs sm:text-sm font-bold text-on-action transition-opacity hover:opacity-90"
        >
          <Wrench className="size-4" strokeWidth={2} aria-hidden="true" />
          <span>اطلب فني عبر المنصة</span>
        </Link>

        <div className="text-xs text-muted-foreground">
          <span>صنايعي وتريد الانضمام؟ </span>
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="font-bold text-accent hover:underline inline-flex items-center gap-1"
          >
            <UserPlus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>انضم كصنايعي جديد للدليل ←</span>
          </a>
        </div>
      </div>
    </div>
  );
}
