"use client";

import type { Dispatch, SetStateAction } from "react";
import { MapPin, Check } from "lucide-react";
import { getCategoryIcon } from "@/features/categories/utils";
import type { SearchCategoryItem, SearchAreaItem } from "../types";
import { SearchVerifiedToggle } from "./SearchVerifiedToggle";

export interface SearchFilterDraft {
  category: string;
  area: string;
  sort: string;
  verifiedOnly: boolean;
}

export interface SearchFiltersSheetContentProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  draft: SearchFilterDraft;
  onDraftChange: Dispatch<SetStateAction<SearchFilterDraft>>;
}

export function SearchFiltersSheetContent({
  categories,
  areas,
  draft,
  onDraftChange,
}: SearchFiltersSheetContentProps) {
  return (
    <div className="space-y-5">
      {/* فلتر التوثيق اليدوي */}
      <div>
        <div className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
          <span className="h-3.5 w-1 rounded-full bg-action" aria-hidden="true" />
          <span>حالة التوثيق</span>
        </div>
        <SearchVerifiedToggle
          checked={draft.verifiedOnly}
          onToggle={() => onDraftChange((p) => ({ ...p, verifiedOnly: !p.verifiedOnly }))}
          fullWidth
        />
      </div>

      <div className="border-t border-border" />

      {/* قسم الترتيب */}
      <div>
        <div className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
          <span className="h-3.5 w-1 rounded-full bg-accent" aria-hidden="true" />
          <span>ترتيب النتائج</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: "recent", label: "الأحدث أولاً" },
            { value: "rating", label: "الأعلى تقييماً" },
            { value: "name", label: "أبجدياً بالاسم" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onDraftChange((p) => ({ ...p, sort: opt.value }))}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer ${
                draft.sort === opt.value
                  ? "border-accent bg-accent/10 text-accent shadow-2xs"
                  : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"
              }`}
            >
              {draft.sort === opt.value && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border" />

      {/* قسم التخصص */}
      <div>
        <div className="text-xs font-bold text-foreground mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-accent" aria-hidden="true" />
            <span>التخصص</span>
          </span>
          {draft.category && (
            <span className="text-xs font-semibold text-accent bg-accent/10 rounded-md px-2 py-0.5">
              {categories.find((c) => c.slug === draft.category || c.id === draft.category)?.name}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onDraftChange((p) => ({ ...p, category: "" }))}
            className={`inline-flex min-h-11 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
              !draft.category
                ? "border-accent bg-accent text-on-accent shadow-2xs"
                : "border-border bg-background text-foreground hover:border-accent"
            }`}
          >
            الكل
          </button>
          {categories.map((cat) => {
            const isActive = draft.category === cat.slug || draft.category === cat.id;
            const Icon = getCategoryIcon(null, cat.slug, cat.name);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onDraftChange((p) => ({ ...p, category: isActive ? "" : cat.slug }))
                }
                className={`inline-flex min-h-11 items-center gap-1.5 justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                  isActive
                    ? "border-accent bg-accent text-on-accent shadow-2xs"
                    : "border-border bg-background text-foreground hover:border-accent"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border" />

      {/* قسم المنطقة */}
      <div>
        <div className="text-xs font-bold text-foreground mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-action" aria-hidden="true" />
            <span>المنطقة</span>
          </span>
          {draft.area && (
            <span className="text-xs font-semibold bg-action text-on-action rounded-md px-2 py-0.5">
              {areas.find((a) => a.slug === draft.area || a.id === draft.area)?.name}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onDraftChange((p) => ({ ...p, area: "" }))}
            className={`inline-flex min-h-11 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
              !draft.area
                ? "border-action bg-action text-on-action shadow-2xs"
                : "border-border bg-background text-foreground hover:border-action"
            }`}
          >
            الكل
          </button>
          {areas.map((a) => {
            const isActive = draft.area === a.slug || draft.area === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onDraftChange((p) => ({ ...p, area: isActive ? "" : a.slug }))}
                className={`inline-flex min-h-11 items-center gap-1 justify-center rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-all ${
                  isActive
                    ? "border-action bg-action text-on-action shadow-2xs"
                    : "border-border bg-background text-foreground hover:border-action"
                }`}
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span>{a.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
