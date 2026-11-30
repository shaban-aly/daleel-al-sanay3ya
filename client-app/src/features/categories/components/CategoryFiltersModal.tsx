"use client";

import { useEffect, useRef, useState } from "react";
import { Check, MapPin } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CategoryVerifiedToggle } from "./CategoryVerifiedToggle";

export interface CategoryFiltersModalProps {
  open: boolean;
  onClose: () => void;
  availableAreas: { id: string; name: string }[];
  selectedArea?: string;
  selectedSort?: string;
  verifiedOnly?: boolean;
  onApply: (area: string | null, sort: string, verifiedOnly: boolean) => void;
  totalCount?: number;
}

export function CategoryFiltersModal({
  open,
  onClose,
  availableAreas,
  selectedArea = "",
  selectedSort = "recent",
  verifiedOnly = false,
  onApply,
  totalCount,
}: CategoryFiltersModalProps) {
  const initialSort = selectedSort === "rating" ? "rating" : "recent";
  const [draftArea, setDraftArea] = useState(selectedArea);
  const [draftSort, setDraftSort] = useState(initialSort);
  const [draftVerified, setDraftVerified] = useState(Boolean(verifiedOnly));
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      const frameId = window.requestAnimationFrame(() => {
        setDraftArea(selectedArea);
        setDraftSort(selectedSort === "rating" ? "rating" : "recent");
        setDraftVerified(Boolean(verifiedOnly));
      });
      return () => window.cancelAnimationFrame(frameId);
    }
    if (!open) {
      wasOpenRef.current = false;
    }
  }, [open, selectedArea, selectedSort, verifiedOnly]);

  const hasDraftFilters = Boolean(draftArea || draftVerified || draftSort !== "recent");

  const handleReset = () => {
    setDraftArea("");
    setDraftSort("recent");
    setDraftVerified(false);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="تعديل خيارات العرض والتصفية"
      footer={(close) => (
        <div className="flex items-center gap-2.5">
          {hasDraftFilters && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleReset}
              className="shrink-0 min-h-11 px-4 text-xs font-bold"
            >
              إعادة ضبط
            </Button>
          )}
          <Button
            type="button"
            onClick={() => {
              onApply(draftArea || null, draftSort, draftVerified);
              close();
            }}
            variant="primary"
            className="flex-1 min-h-11 text-xs font-bold gap-1"
          >
            <span>عرض النتائج</span>
            {typeof totalCount === "number" && (
              <span dir="ltr" className="tabular-nums font-mono">
                ({totalCount})
              </span>
            )}
          </Button>
        </div>
      )}
    >
      <div className="space-y-5">
        {/* قسم الترتيب */}
        <div>
          <div className="text-xs font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-accent" aria-hidden="true" />
            <span>ترتيب النتائج</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: "recent", label: "الأحدث أولاً" },
              { value: "rating", label: "الأعلى تقييماً" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDraftSort(opt.value)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer ${
                  draftSort === opt.value
                    ? "border-accent bg-accent/10 text-accent shadow-2xs"
                    : "border-border bg-background text-muted-foreground hover:border-accent hover:text-foreground"
                }`}
              >
                {draftSort === opt.value && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* فلتر الموثق فقط */}
        <div>
          <div className="text-xs font-bold text-foreground mb-2.5 flex items-center gap-1.5">
            <span className="h-3.5 w-1 rounded-full bg-action" aria-hidden="true" />
            <span>حالة التوثيق</span>
          </div>
          <CategoryVerifiedToggle
            checked={draftVerified}
            onClick={() => setDraftVerified((prev) => !prev)}
            compact
          />
        </div>

        <div className="border-t border-border" />

        {/* قسم المناطق */}
        <div>
          <div className="text-xs font-bold text-foreground mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="h-3.5 w-1 rounded-full bg-accent" aria-hidden="true" />
              <span>اختر المنطقة</span>
            </span>
            {draftArea && (
              <span className="text-xs font-semibold text-accent bg-accent/10 rounded-md px-2 py-0.5">
                {availableAreas.find((a) => a.id === draftArea)?.name}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDraftArea("")}
              className={`inline-flex min-h-11 items-center justify-center rounded-full border px-3.5 py-1 text-xs font-semibold cursor-pointer transition-all ${
                !draftArea
                  ? "border-accent bg-accent text-on-accent shadow-2xs"
                  : "border-border bg-background text-foreground hover:border-accent"
              }`}
            >
              كل المناطق
            </button>
            {availableAreas.map((area) => {
              const isActive = draftArea === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setDraftArea(isActive ? "" : area.id)}
                  className={`inline-flex min-h-11 items-center gap-1 justify-center rounded-full border px-3.5 py-1 text-xs font-semibold cursor-pointer transition-all ${
                    isActive
                      ? "border-accent bg-accent text-on-accent shadow-2xs"
                      : "border-border bg-background text-foreground hover:border-accent"
                  }`}
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span>{area.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
