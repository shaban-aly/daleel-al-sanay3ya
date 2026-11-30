import { isValidUuid } from "@/lib/utils";

/**
 * مفتاح التخزين المعتمد للمفضلة في localStorage
 */
export const FAVORITES_STORAGE_KEY = "daleel_favorites_v1";

/**
 * اسم الحدث المخصص للمزامنة الفورية بين مكونات الصفحة الواحدة
 */
export const FAVORITES_CHANGED_EVENT = "daleel_favorites_changed";

/**
 * الحد الأقصى المسموح به لعدد المعرفات المحفوظة لمنع إساءة الاستخدام
 */
export const MAX_FAVORITES_LIMIT = 100;

function normalizeFavoriteIds(ids: unknown[]): string[] {
  const uniqueValidIds = new Set<string>();
  for (const item of ids) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (isValidUuid(trimmed)) {
      uniqueValidIds.add(trimmed);
      if (uniqueValidIds.size >= MAX_FAVORITES_LIMIT) break;
    }
  }
  return Array.from(uniqueValidIds);
}

/**
 * قراءة آمنة لقائمة المعرفات من localStorage مع التحقق من صحة المعرفات وحماية SSR
 */
export function readFavoritesFromStorage(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return normalizeFavoriteIds(parsed);
  } catch {
    return [];
  }
}

/**
 * كتابة آمنة لقائمة المعرفات إلى localStorage وبث حدث التحديث
 */
export function writeFavoritesToStorage(ids: string[]): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const uniqueIds = normalizeFavoriteIds(ids);

    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(uniqueIds)
    );

    // إشعار كافة المكونات داخل النافذة الحالية
    window.dispatchEvent(
      new CustomEvent(FAVORITES_CHANGED_EVENT, { detail: uniqueIds })
    );

    return true;
  } catch {
    return false;
  }
}

/**
 * الاستماع لتحديثات المفضلة عبر النوافذ المختلفة (storage event) وداخل النافذة (custom event)
 */
export function subscribeToFavorites(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FAVORITES_STORAGE_KEY) {
      onStoreChange();
    }
  };

  const handleCustom = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(FAVORITES_CHANGED_EVENT, handleCustom);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(FAVORITES_CHANGED_EVENT, handleCustom);
  };
}
