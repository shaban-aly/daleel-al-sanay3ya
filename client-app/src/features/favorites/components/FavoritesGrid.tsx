"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchFavoriteTechnicians } from "../hooks/useFavoriteTechnicians";
import { TechnicianCard } from "@/features/technicians/components/TechnicianCard";
import type { PublicTechnician } from "../types";
import type { FavoritesGridProps } from "../types";

interface LoadedFavoritesState {
  items: PublicTechnician[];
  fetchedIds: string[];
  error: string | null;
}

const FAVORITES_LOAD_ERROR_MESSAGE =
  "تعذر تحميل بيانات الصنايعية المحفوظين حالياً. يرجى التحقق من الاتصال والمحاولة مرة أخرى.";

export function FavoritesGrid({ favorites, onPrune }: FavoritesGridProps) {
  const [loadedState, setLoadedState] = useState<LoadedFavoritesState>({
    items: [],
    fetchedIds: [],
    error: null,
  });
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleRetry = useCallback(() => {
    setLoadedState((prev) => ({
      items: prev.items,
      fetchedIds: [],
      error: null,
    }));
  }, []);

  const hasAllFetched = useMemo(() => {
    if (favorites.length === 0) return true;
    const fetchedSet = new Set(loadedState.fetchedIds);
    return favorites.every((id) => fetchedSet.has(id));
  }, [favorites, loadedState.fetchedIds]);

  const loading = favorites.length > 0 && !hasAllFetched;

  const technicians = useMemo(() => {
    if (favorites.length === 0) return [];
    const favSet = new Set(favorites);
    return loadedState.items.filter((t) => favSet.has(t.id));
  }, [favorites, loadedState.items]);

  useEffect(() => {
    if (favorites.length === 0 || hasAllFetched) {
      return;
    }

    let isCancelled = false;

    fetchFavoriteTechnicians(favorites)
      .then((res) => {
        if (isCancelled) return;
        if (res.success === true) {
          setLoadedState({
            items: res.data,
            fetchedIds: [...favorites],
            error: null,
          });
          // إذا كانت هناك معرفات غير نشطة في المفضلة (حتى لو أصبحت data فارغة)، نقوم بالتقليم فورياً
          if (onPrune && res.data.length < favorites.length) {
            const activeIds = res.data.map((t) => t.id);
            onPrune(activeIds);
          }
        } else {
          console.error("Failed to load favorite technicians:", res.error);
          setLoadedState((prev) => ({
            items: prev.items,
            fetchedIds: [...favorites],
            error: FAVORITES_LOAD_ERROR_MESSAGE,
          }));
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.error("Failed to load favorite technicians:", err);
          setLoadedState((prev) => ({
            items: prev.items,
            fetchedIds: [...favorites],
            error: FAVORITES_LOAD_ERROR_MESSAGE,
          }));
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [favorites, hasAllFetched, onPrune]);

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

  const activeCategory =
    selectedCategory && categoryStats.some((c) => c.name === selectedCategory)
      ? selectedCategory
      : null;

  // قائمة الفنيين بعد تطبيق فلتر التخصص
  const filteredTechnicians = useMemo(() => {
    if (!activeCategory) return technicians;
    return technicians.filter((tech) => tech.category_name === activeCategory);
  }, [technicians, activeCategory]);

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

  if (loadedState.error && technicians.length === 0) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-card)] border border-danger/30 bg-danger/10 p-6 text-center space-y-4"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/15 text-danger">
          <AlertCircle className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">
            تعذر تحميل المفضلة
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {loadedState.error}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-5 py-2.5 text-sm font-bold text-foreground hover:bg-popover transition-colors cursor-pointer"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          <span>إعادة المحاولة</span>
        </button>
      </div>
    );
  }

  if (technicians.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">قائمة الصنايعية المحفوظين</h2>
      {loadedState.error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-danger">
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{loadedState.error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-elevated px-4 py-1.5 text-xs font-bold text-foreground hover:bg-popover transition-colors cursor-pointer"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}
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
            aria-selected={activeCategory === null}
            onClick={() => setSelectedCategory(null)}
            className={`inline-flex min-h-11 sm:min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer select-none ${
              activeCategory === null
                ? "bg-accent text-on-accent shadow-xs"
                : "border border-border bg-card text-foreground hover:border-accent hover:bg-elevated"
            }`}
          >
            <span>الكل</span>
            <span
              dir="ltr"
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                activeCategory === null
                  ? "bg-on-accent/20 text-on-accent"
                  : "bg-muted/15 text-muted-foreground"
              }`}
            >
              {technicians.length}
            </span>
          </button>

          {categoryStats.map(({ name, count }) => {
            const isSelected = activeCategory === name;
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
                  dir="ltr"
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
