"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SearchData } from "../lib/search-engine";

const MAX_AGE_MS = 5 * 60 * 1000;

interface SearchDataSnapshot {
  data: SearchData | null;
  failed: boolean;
}

let cachedData: SearchData | null = null;
let cachedAt = 0;
let inflight: Promise<SearchData> | null = null;
let snapshot: SearchDataSnapshot = { data: null, failed: false };
const listeners = new Set<() => void>();

function emitSnapshot() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SearchDataSnapshot {
  return snapshot;
}

function fetchSearchData(): Promise<SearchData> {
  if (inflight) return inflight;
  inflight = fetch("/api/search-data", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("search data request failed");
      return response.json() as Promise<SearchData>;
    })
    .then((data) => {
      cachedData = data;
      cachedAt = Date.now();
      snapshot = { data, failed: false };
      emitSnapshot();
      return data;
    })
    .catch((err) => {
      snapshot = { data: cachedData, failed: true };
      emitSnapshot();
      throw err;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/**
 * بيانات البحث المصغّرة (تخصصات/مناطق/صنايعية) — تُجلب مرة واحدة للجلسة
 * ثم تُحسب الاقتراحات محلياً دون استدعاء سيرفر لكل ضغطة حرف.
 */
export function useSearchData(enabled = true) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!enabled) return;
    if (cachedData && Date.now() - cachedAt < MAX_AGE_MS) {
      return;
    }
    void fetchSearchData().catch(() => undefined);
  }, [enabled]);

  return state;
}
