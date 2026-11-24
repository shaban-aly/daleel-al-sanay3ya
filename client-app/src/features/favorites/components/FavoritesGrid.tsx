"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { getFavoriteTechniciansAction } from "../actions";
import { TechnicianCard } from "@/features/technicians/components/TechnicianCard";
import type { PublicTechnician } from "../types";
import type { FavoritesGridProps } from "../types";

export function FavoritesGrid({ favorites, onPrune }: FavoritesGridProps) {
  const [technicians, setTechnicians] = useState<PublicTechnician[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const prevFavoritesRef = useRef<string[]>(favorites);

  useEffect(() => {
    const prevFavorites = prevFavoritesRef.current;
    prevFavoritesRef.current = favorites;

    // إذا كان التغيير هو مجرد إزالة/إلغاء حفظ فني، نحدث الحالة محلياً وفورياً لمنع وميض السكيلتون
    const isRemoval =
      prevFavorites.length > 0 &&
      favorites.length < prevFavorites.length &&
      favorites.every((id) => prevFavorites.includes(id));

    if (isRemoval) {
      setTechnicians((prev) => prev.filter((t) => favorites.includes(t.id)));
      return;
    }

    if (favorites.length === 0) {
      setTechnicians([]);
      setLoading(false);
      return;
    }

    let isCancelled = false;
    setLoading(true);

    getFavoriteTechniciansAction(favorites)
      .then((res) => {
        if (isCancelled) return;
        if (res.success) {
          setTechnicians(res.data);
          // إذا كانت هناك معرفات غير نشطة في المفضلة (حتى لو أصبحت data فارغة)، نقوم بالتقليم فورياً
          if (onPrune && res.data.length < favorites.length) {
            const activeIds = res.data.map((t) => t.id);
            onPrune(activeIds);
          }
        } else {
          console.error("Failed to load favorite technicians:", res.error);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.error("Failed to load favorite technicians:", err);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [favorites, onPrune]);

  // استخراج قائمة التخصصات الفريدة مع عداد كل مهنة
  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const tech of technicians) {
      if (tech.category_name) {
        map.set(tech.category_name, (map.get(tech.category_name) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [technicians]);

  // قائمة الفنيين بعد تطبيق فلتر التخصص
  const filteredTechnicians = useMemo(() => {
    if (!selectedCategory) return technicians;
    return technicians.filter((tech) => tech.category_name === selectedCategory);
  }, [technicians, selectedCategory]);

  // إذا تم تغيير القائمة ولم يعد التخصص المحدد موجوداً، نعيد الضبط إلى "الكل"
  useEffect(() => {
    if (selectedCategory && !categoryStats.some((c) => c.name === selectedCategory)) {
      setSelectedCategory(null);
    }
  }, [selectedCategory, categoryStats]);

  if (loading) {
    return (
      <div
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="جاري تحميل الفنيين المفضلين"
      >
        {Array.from({ length: Math.min(favorites.length || 3, 6) }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-xs animate-pulse motion-reduce:animate-none"
          >
            <div className="aspect-4/3 w-full bg-elevated/70" />
            <div className="p-4 space-y-3">
              <div className="h-5 w-2/3 rounded-lg bg-elevated/70" />
              <div className="h-4 w-1/3 rounded-lg bg-elevated/50" />
              <div className="h-3 w-5/6 rounded-lg bg-elevated/40" />
            </div>
            <div className="border-t border-border p-3 grid grid-cols-2 gap-2">
              <div className="h-10 rounded-xl bg-elevated/60" />
              <div className="h-10 rounded-xl bg-elevated/60" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (technicians.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">قائمة الصنايعية المحفوظين</h2>
      {/* فلاتر سريعة بالمهنة عند تعدد المهن المحفوظة */}
      {categoryStats.length > 1 && (
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
          role="tablist"
          aria-label="تصفية المفضلات حسب المهنة"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === null}
            onClick={() => setSelectedCategory(null)}
            className={`inline-flex min-h-11 sm:min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer select-none ${
              selectedCategory === null
                ? "bg-accent text-on-accent shadow-xs"
                : "border border-border bg-card text-foreground hover:border-accent hover:bg-elevated"
            }`}
          >
            <span>الكل</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                selectedCategory === null
                  ? "bg-on-accent/20 text-on-accent"
                  : "bg-muted/15 text-muted-foreground"
              }`}
            >
              {technicians.length}
            </span>
          </button>

          {categoryStats.map(({ name, count }) => {
            const isSelected = selectedCategory === name;
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(isSelected ? null : name)}
                className={`inline-flex min-h-11 sm:min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer select-none ${
                  isSelected
                    ? "bg-accent text-on-accent shadow-xs"
                    : "border border-border bg-card text-foreground hover:border-accent hover:bg-elevated"
                }`}
              >
                <span>{name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isSelected
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-muted/15 text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* شبكة كروت الفنيين المحفوظين */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTechnicians.map((tech, index) => (
          <TechnicianCard
            key={tech.id}
            technician={tech}
            priority={index < 3}
          />
        ))}
      </div>
    </div>
  );
}
