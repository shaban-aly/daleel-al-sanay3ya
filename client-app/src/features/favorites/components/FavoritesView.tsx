"use client";

import { AlertCircle } from "lucide-react";
import { useFavorites } from "../hooks/useFavorites";
import { FavoritesHeader } from "./FavoritesHeader";
import { FavoritesGrid } from "./FavoritesGrid";
import { FavoritesEmptyState } from "./FavoritesEmptyState";

export function FavoritesView() {
  const { favorites, count, isReady, storageError, clearFavorites, pruneFavorites } =
    useFavorites();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8 space-y-6">
      <FavoritesHeader count={isReady ? count : 0} onClear={clearFavorites} />

      {storageError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{storageError}</span>
        </div>
      )}

      {!isReady ? (
        <div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="جاري تحميل المفضلة"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-xs animate-pulse motion-reduce:animate-none"
            >
              <div className="aspect-4/3 w-full bg-elevated/70" />
              <div className="p-4 space-y-3">
                <div className="h-5 w-2/3 rounded-lg bg-elevated/70" />
                <div className="h-4 w-1/3 rounded-lg bg-elevated/50" />
              </div>
            </div>
          ))}
        </div>
      ) : count === 0 ? (
        <FavoritesEmptyState />
      ) : (
        <FavoritesGrid favorites={favorites} onPrune={pruneFavorites} />
      )}
    </div>
  );
}
