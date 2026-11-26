"use client";

import { isValidUuid } from "@/lib/utils";
import type { FavoriteActionResult } from "../types";

const CACHE_TTL_MS = 30 * 1000;
const MAX_CACHE_ENTRIES = 50;

interface CacheEntry {
  result: FavoriteActionResult;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<FavoriteActionResult>>();

/**
 * جلب بيانات الفنيين المفضلين عبر GET /api/favorites مع إزالة تكرار الطلبات المتزامنة وكاش قصير بالذاكرة
 */
export async function fetchFavoriteTechnicians(
  ids: string[]
): Promise<FavoriteActionResult> {
  if (!Array.isArray(ids) || ids.length === 0) {
    return { success: true, data: [] };
  }

  const normalizedIds = Array.from(
    new Set(
      ids
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim())
        .filter(isValidUuid)
    )
  )
    .sort()
    .slice(0, 100);

  if (normalizedIds.length === 0) {
    return { success: true, data: [] };
  }

  const cacheKey = normalizedIds.join(",");
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.result;
  }

  const inflight = inflightRequests.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const requestPromise = fetch(
    `/api/favorites?ids=${encodeURIComponent(cacheKey)}`,
    { cache: "no-store" }
  )
    .then(async (response): Promise<FavoriteActionResult> => {
      const payload = (await response
        .json()
        .catch(() => null)) as FavoriteActionResult | null;

      if (!response.ok || !payload || !payload.success) {
        return {
          success: false,
          data: [],
          error: payload?.error || `HTTP ${response.status}`,
        };
      }

      if (memoryCache.size >= MAX_CACHE_ENTRIES) {
        memoryCache.clear();
      }
      memoryCache.set(cacheKey, {
        result: payload,
        timestamp: Date.now(),
      });

      return payload;
    })
    .catch((err): FavoriteActionResult => ({
      success: false,
      data: [],
      error: err instanceof Error ? err.message : "Network error",
    }))
    .finally(() => {
      inflightRequests.delete(cacheKey);
    });

  inflightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}
