"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useFavorites } from "../hooks/useFavorites";

export function HeaderFavoriteLink() {
  const { count, isReady } = useFavorites();
  const showBadge = isReady && count > 0;
  const label = showBadge ? `المفضلة (${count})` : "المفضلة";

  return (
    <Link
      href="/favorites"
      aria-label={label}
      title={label}
      className="relative flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-all duration-150 hover:border-accent hover:text-accent hover:bg-elevated active:scale-95 select-none shadow-xs"
    >
      <Bookmark
        className={`size-4.5 transition-transform ${showBadge ? "fill-accent/20 text-accent" : ""}`}
        strokeWidth={2}
        aria-hidden="true"
      />

      {showBadge && (
        <span
          dir="ltr"
          aria-hidden="true"
          className="absolute -top-1.5 -end-1.5 flex min-w-5 h-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent shadow-xs animate-in zoom-in-50 duration-200 tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
