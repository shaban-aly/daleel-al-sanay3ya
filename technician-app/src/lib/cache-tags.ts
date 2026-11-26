export interface TechnicianCacheTagsOptions {
  includeListings?: boolean;
  includeCategoriesTaxonomy?: boolean;
}

/**
 * استخراج الـ slug من كائن أو مصفوفة علاقة categories(slug) العائدة من PostgREST
 */
export function extractRelationSlug(relationContainer: unknown): string | null {
  if (!relationContainer || typeof relationContainer !== "object") {
    return null;
  }

  if (Array.isArray(relationContainer)) {
    const first = relationContainer[0];
    return extractRelationSlug(first);
  }

  const record = relationContainer as { slug?: unknown; categories?: unknown };
  if (typeof record.slug === "string" && record.slug.trim()) {
    return record.slug.trim();
  }

  if ("categories" in record && record.categories !== undefined) {
    return extractRelationSlug(record.categories);
  }

  return null;
}

/**
 * بناء وسوم الكاش الحبيبية لتطبيق العميل عند تحديث بيانات الصنايعي الظاهر في الدليل.
 * طبقاً لدستور الكاش (CACHING.md): تعديل الصنايعي لا يبطل taxonomy:areas ولا taxonomy:categories افتراضياً.
 */
export function buildTechnicianCacheTags(
  technicianId: string,
  categorySlug: string | null,
  options: TechnicianCacheTagsOptions = {}
): string[] {
  const tags = new Set<string>();
  const cleanId = technicianId.trim();
  const { includeListings = true, includeCategoriesTaxonomy = false } = options;

  if (includeListings) {
    tags.add("home:featured");
  }

  if (includeCategoriesTaxonomy) {
    tags.add("taxonomy:categories");
  }

  if (cleanId) {
    tags.add(`technician:${cleanId}`);
  }

  if (includeListings && categorySlug && categorySlug.trim()) {
    tags.add(`category:${categorySlug.trim()}`);
  }

  return Array.from(tags);
}
