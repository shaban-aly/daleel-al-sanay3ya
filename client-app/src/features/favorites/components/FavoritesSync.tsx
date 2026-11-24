"use client";

import { useEffect, useRef } from "react";
import { useFavorites } from "../hooks/useFavorites";
import { getFavoriteTechniciansAction } from "../actions";

export function FavoritesSync() {
  const { favorites, isReady, pruneFavorites } = useFavorites();
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    if (!isReady || favorites.length === 0 || hasSyncedRef.current) return;
    hasSyncedRef.current = true;

    let isCancelled = false;
    getFavoriteTechniciansAction(favorites)
      .then((res) => {
        if (isCancelled || !res.success) return;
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
  }, [isReady, favorites, pruneFavorites]);

  return null;
}
