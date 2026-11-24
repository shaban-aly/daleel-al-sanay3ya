/**
 * دالة مساعدة لتحديث معلمات رابط البحث مع الحفاظ على الفلاتر الأخرى
 */
export function buildSearchUrl(
  current: { q?: string; category?: string; area?: string; sort?: string },
  updates: Partial<{ q?: string; category?: string; area?: string; sort?: string }>
): string {
  const merged = {
    q: updates.q !== undefined ? updates.q : current.q,
    category: updates.category !== undefined ? updates.category : current.category,
    area: updates.area !== undefined ? updates.area : current.area,
    sort: updates.sort !== undefined ? updates.sort : current.sort,
  };

  const params = new URLSearchParams();

  if (merged.q && merged.q.trim()) {
    params.set("q", merged.q.trim());
  }

  if (merged.category && merged.category.trim()) {
    params.set("category", merged.category.trim());
  }

  if (merged.area && merged.area.trim()) {
    params.set("area", merged.area.trim());
  }

  if (merged.sort && merged.sort.trim() && merged.sort !== "recent" && merged.sort !== "verified") {
    params.set("sort", merged.sort.trim());
  }

  const queryString = params.toString();
  return queryString ? `/search?${queryString}` : "/search";
}
