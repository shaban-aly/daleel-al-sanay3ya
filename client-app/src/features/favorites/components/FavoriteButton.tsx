"use client";

import React, { useCallback } from "react";
import { Bookmark } from "lucide-react";
import { useFavorites } from "../hooks/useFavorites";
import type { FavoriteButtonProps } from "../types";

export function FavoriteButton({
  technicianId,
  variant = "card",
  className = "",
  onToggle,
}: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite, isReady } = useFavorites();
  const isFav = isReady ? isFavorite(technicianId) : false;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const nextState = toggleFavorite(technicianId);
      if (onToggle) {
        onToggle(nextState);
      }
    },
    [technicianId, toggleFavorite, onToggle]
  );

  const label = isFav ? "إزالة الفني من المفضلة" : "حفظ الفني في المفضلة";

  if (variant === "profile") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        aria-pressed={isFav}
        title={label}
        className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm sm:text-base font-bold transition-all duration-150 active:scale-[0.98] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          isFav
            ? "border-accent/40 bg-accent/15 text-accent shadow-2xs hover:bg-accent/25"
            : "border-border bg-card text-foreground hover:border-accent hover:text-accent hover:bg-elevated"
        } ${className}`}
      >
        <Bookmark
          className={`size-4.5 sm:size-5 transition-transform duration-150 ${
            isFav ? "fill-current text-accent scale-110" : "text-muted-foreground"
          }`}
          aria-hidden="true"
        />
        <span>{isFav ? "محفوظ في مفضلتي" : "حفظ في المفضلة"}</span>
      </button>
    );
  }

  // الوضع الافتراضي: زر عائم للكارت (variant="card")
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={isFav}
      title={label}
      className={`relative flex size-8 sm:size-9 items-center justify-center rounded-full border backdrop-blur-md shadow-2xs transition-all duration-150 active:scale-90 cursor-pointer select-none before:absolute before:-inset-1.5 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        isFav
          ? "border-accent/50 bg-accent/20 text-accent hover:bg-accent/30"
          : "border-border/80 bg-elevated/85 text-muted-foreground hover:border-accent/60 hover:text-foreground hover:bg-elevated"
      } ${className}`}
    >
      <Bookmark
        className={`size-4 sm:size-4.5 transition-transform duration-150 ${
          isFav ? "fill-current text-accent scale-110" : ""
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
