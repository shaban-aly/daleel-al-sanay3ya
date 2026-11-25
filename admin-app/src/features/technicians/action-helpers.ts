/**
 * استخراج الـ slug بأمان تام وبدون أي استخدام لـ any
 */
export function getCategorySlug(tech: unknown): string | null {
  if (!tech || typeof tech !== "object") return null;
  const categories = (tech as { categories?: unknown }).categories;
  if (!categories || typeof categories !== "object") return null;

  if (Array.isArray(categories)) {
    const first = categories[0] as { slug?: unknown } | undefined;
    return typeof first?.slug === "string" ? first.slug : null;
  }

  const obj = categories as { slug?: unknown };
  return typeof obj.slug === "string" ? obj.slug : null;
}
