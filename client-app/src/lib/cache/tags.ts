/**
 * سجل وسوم الكاش (Cache Tags Registry) المعتمد لمشروع دليل الصنايعية
 */
export const CACHE_TAGS = {
  categories: "taxonomy:categories",
  areas: "taxonomy:areas",
  homeFeatured: "home:featured",
  publicSettings: "settings:public",
  contactOverride: "settings:contact-override",
  category: (slug: string) => `category:${slug}`,
  technician: (id: string) => `technician:${id}`,
} as const;
