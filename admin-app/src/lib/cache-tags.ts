import type { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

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
 * بناء قائمة وسوم الكاش المتأثرة بتحديث بيانات الصنايعي أو تقييماته
 */
export function buildTechnicianCacheTags(
  technicianId: string,
  categorySlug: string | null,
  options: TechnicianCacheTagsOptions = {}
): string[] {
  const tags = new Set<string>();
  const cleanId = technicianId.trim();
  const { includeListings = true, includeCategoriesTaxonomy = true } = options;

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

/**
 * جلب slug المهنة وحالة التحقق للصنايعي عبر استعلام واحد متداخل
 */
export async function resolveTechnicianCategorySlug(
  supabase: ServerSupabaseClient,
  technicianId: string
): Promise<{
  categorySlug: string | null;
  verificationStatus: string | null;
  error?: string;
}> {
  const { data, error } = await supabase
    .from("technicians")
    .select("verification_status, categories(slug)")
    .eq("id", technicianId)
    .maybeSingle();

  if (error) {
    console.error("Error resolving technician category slug:", error.message);
    return {
      categorySlug: null,
      verificationStatus: null,
      error: error.message,
    };
  }

  if (!data) {
    return {
      categorySlug: null,
      verificationStatus: null,
    };
  }

  return {
    categorySlug: extractRelationSlug(data.categories),
    verificationStatus:
      typeof data.verification_status === "string"
        ? data.verification_status
        : null,
  };
}

/**
 * تجميع وسوم الكاش للفنيين المعتمدين النشطين ذوي الاشتراك الساري المرتبطين بمهنة أو منطقة معينة
 */
export async function resolveTaxonomyTechniciansTags(
  supabase: ServerSupabaseClient,
  filterColumn: "category_id" | "area_id",
  filterValue: string,
  baseTags: string[]
): Promise<string[]> {
  const tags = new Set<string>(
    baseTags.map((tag) => tag.trim()).filter(Boolean)
  );

  const { data, error } = await supabase
    .from("technicians")
    .select("id, categories(slug)")
    .eq(filterColumn, filterValue)
    .eq("verification_status", "approved")
    .eq("is_active", true)
    .gt("subscription_ends_at", new Date().toISOString())
    .limit(500);

  if (error) {
    console.error(
      `Error resolving taxonomy technician tags for ${filterColumn}:`,
      error.message
    );
    tags.add("home:featured");
    if (filterColumn === "area_id") {
      tags.add("taxonomy:categories");
    }
    return Array.from(tags);
  }

  if ((data?.length ?? 0) > 0) {
    tags.add("taxonomy:categories");
    tags.add("home:featured");
  }

  for (const row of data || []) {
    if (row.id) {
      tags.add(`technician:${row.id}`);
    }
    const slug = extractRelationSlug(row.categories);
    if (slug) {
      tags.add(`category:${slug}`);
    }
  }

  return Array.from(tags);
}
