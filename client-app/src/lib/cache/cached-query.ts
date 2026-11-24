import { unstable_cache } from "next/cache";

export interface CachedQueryOptions {
  tags: string[];
  revalidate?: number; // default: 86400 (24h)
}

/**
 * مغلف موحد للاستعلامات العامة في Next.js باستخدام unstable_cache
 * يطبق مدة بقاء 24 ساعة افتراضياً ويدعم On-Demand Revalidation عبر الوسوم.
 */
export function cachedQuery<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: CachedQueryOptions
): (...args: TArgs) => Promise<TResult> {
  return unstable_cache(fn, keyParts, {
    tags: options.tags,
    revalidate: options.revalidate ?? 86400,
  });
}
