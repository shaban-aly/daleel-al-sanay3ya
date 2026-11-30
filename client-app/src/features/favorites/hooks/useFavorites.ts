"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import {
  FAVORITES_STORAGE_KEY,
  readFavoritesFromStorage,
  writeFavoritesToStorage,
  subscribeToFavorites,
} from "../lib/storage";

const STORAGE_WRITE_ERROR_MESSAGE =
  "تعذر حفظ التغييرات في ذاكرة المتصفح. تأكد من إتاحة التخزين المحلي.";

const EMPTY_FAVORITES: string[] = [];
let cachedRaw: string | null = null;
let cachedSnapshot: string[] = EMPTY_FAVORITES;

const emptySubscribe = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

function getFavoritesSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_FAVORITES;

  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }

    cachedRaw = raw;
    cachedSnapshot = readFavoritesFromStorage();
    return cachedSnapshot;
  } catch {
    return EMPTY_FAVORITES;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_FAVORITES;
}

/**
 * خطاف تفاعلي لإدارة قائمة الفنيين المفضلين مع مزامنة فورية عبر useSyncExternalStore
 */
export function useFavorites() {
  const [storageError, setStorageError] = useState<string | null>(null);

  const favorites = useSyncExternalStore(
    subscribeToFavorites,
    getFavoritesSnapshot,
    getServerSnapshot
  );

  const isReady = useSyncExternalStore(
    emptySubscribe,
    getClientTrue,
    getServerFalse
  );

  const isFavorite = useCallback(
    (id: string): boolean => {
      if (!id) return false;
      return favorites.includes(id);
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    (id: string): boolean => {
      if (!id) return false;

      const current = readFavoritesFromStorage();
      const exists = current.includes(id);

      const next = exists
        ? current.filter((item) => item !== id)
        : [id, ...current.filter((item) => item !== id)];

      const saved = writeFavoritesToStorage(next);
      if (!saved) {
        setStorageError(STORAGE_WRITE_ERROR_MESSAGE);
        return false;
      }

      setStorageError(null);
      return !exists;
    },
    []
  );

  const removeFavorite = useCallback((id: string): boolean => {
    if (!id) return false;
    const current = readFavoritesFromStorage();
    const next = current.filter((item) => item !== id);
    const saved = writeFavoritesToStorage(next);
    setStorageError(saved ? null : STORAGE_WRITE_ERROR_MESSAGE);
    return saved;
  }, []);

  const clearFavorites = useCallback((): boolean => {
    const saved = writeFavoritesToStorage([]);
    setStorageError(saved ? null : STORAGE_WRITE_ERROR_MESSAGE);
    return saved;
  }, []);

  const pruneFavorites = useCallback((activeIds: string[]): boolean => {
    if (!Array.isArray(activeIds)) return false;
    const activeSet = new Set(activeIds);
    const current = readFavoritesFromStorage();
    const pruned = current.filter((id) => activeSet.has(id));

    if (pruned.length !== current.length) {
      const saved = writeFavoritesToStorage(pruned);
      setStorageError(saved ? null : STORAGE_WRITE_ERROR_MESSAGE);
      return saved;
    }

    return true;
  }, []);

  return {
    favorites,
    isReady,
    count: favorites.length,
    storageError,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    clearFavorites,
    pruneFavorites,
  };
}
