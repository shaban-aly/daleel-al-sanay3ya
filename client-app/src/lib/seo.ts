import { APP_DESCRIPTION, APP_NAME, getSiteUrl } from "@/lib/constants";
import { buildAvatarUrl } from "@/lib/storage";
import { sanitizeEgyptianPhone } from "@/lib/utils";
import type { PublicTechnician } from "@/features/technicians/types";

/**
 * تسلسل آمن لبيانات JSON-LD داخل وسوم <script> لمنع كسر الوسم عبر محارف <
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * بيانات Schema.org للصفحة الرئيسية (WebSite + Organization)
 */
export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: APP_NAME,
        description: APP_DESCRIPTION,
        url: siteUrl,
        inLanguage: "ar",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: APP_NAME,
        url: siteUrl,
        logo: `${siteUrl}/web-app-manifest-512x512.png`,
        areaServed: "محافظة السويس",
      },
    ],
  };
}

/**
 * مسار التنقل (BreadcrumbList) بروابط مطلقة
 */
export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

/**
 * بيانات صفحة تصنيف (CollectionPage)
 */
export function buildCollectionJsonLd({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: `${siteUrl}${path}`,
    inLanguage: "ar",
    isPartOf: {
      "@type": "WebSite",
      name: APP_NAME,
      url: siteUrl,
    },
  };
}

/**
 * بيانات ملف الصنايعي (LocalBusiness) لصفحات البروفايل الفردية
 */
export function buildTechnicianJsonLd(
  technician: PublicTechnician,
  categorySlug?: string
) {
  const siteUrl = getSiteUrl();
  const imageUrl = buildAvatarUrl(technician.avatar_url);
  const roleTitle = technician.category_technician_title || technician.category_name;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: technician.full_name,
    description:
      technician.bio ||
      `${roleTitle} ${technician.is_verified ? "معتمد وموثق" : "معتمد"} في منطقة ${technician.area_name} بالسويس.`,
    url: `${siteUrl}/technicians/${technician.id}`,
    areaServed: "محافظة السويس",
    address: {
      "@type": "PostalAddress",
      streetAddress: technician.area_name,
      addressLocality: "Suez",
      addressRegion: "Suez",
      addressCountry: "EG",
    },
  };

  if (!technician.is_contact_overridden) {
    const sanitizedPhone = sanitizeEgyptianPhone(technician.phone);
    data.telephone = sanitizedPhone
      ? `+2${sanitizedPhone}`
      : technician.phone;
  }

  if (imageUrl) {
    data.image = imageUrl;
  }

  if (categorySlug) {
    data.knowsAbout = technician.category_name;
    data.mainEntityOfPage = `${siteUrl}/categories/${encodeURIComponent(categorySlug)}`;
  }

  if (
    technician.reviews_count &&
    technician.reviews_count > 0 &&
    technician.avg_rating &&
    Number(technician.avg_rating) > 0
  ) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(technician.avg_rating),
      reviewCount: technician.reviews_count,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return data;
}
