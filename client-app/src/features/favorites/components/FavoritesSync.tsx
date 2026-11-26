"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useFavorites } from "../hooks/useFavorites";
import { fetchFavoriteTechnicians } from "../hooks/useFavoriteTechnicians";

export function FavoritesSync() {
  const pathname = usePathname();
  const { favorites, isReady, pruneFavorites } = useFavorites();
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    if (pathname === "/favorites") return;
    if (!isReady || favorites.length === 0 || hasSyncedRef.current) return;
    hasSyncedRef.current = true;

    let isCancelled = false;
    fetchFavoriteTechnicians(favorites)
      .then((res) => {
        if (isCancelled || res.success !== true) return;
        if (res.data.length < favorites.length) {
          const activeIds = res.data.map((t) => t.id);
          pruneFavorites(activeIds);
        }
      })
      .catch(() => {
        // فشل صامت في الخلفية دون التأثير على عمل التطبيق
      });

    return () => {
      isCancelled = true;
    };
  }, [pathname, isReady, favorites, pruneFavorites]);

  return null;
}
