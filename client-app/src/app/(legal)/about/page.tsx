import type { Metadata } from "next";
import {
  AboutHero,
  AboutStory,
  AboutFeatures,
  AboutValues,
  AboutSuezPride,
  AboutCta,
} from "@/features/about";
import { APP_NAME, APP_DESCRIPTION, getSiteUrl } from "@/lib/constants";
import { serializeJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "عن دليل الصنايعية — منصة بأيدي شباب السويس",
  description:
    "تعرف على قصة دليل الصنايعية في السويس: مبادرة شبابية مجانية تربط أهالي السويس بأمهر الحرفيين والفنيين الموثوقين بدون وسيط وبدون عمولات.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `عن ${APP_NAME} في السويس`,
    description: APP_DESCRIPTION,
    url: `${siteUrl}/about`,
    mainEntity: {
      "@type": "Organization",
      name: APP_NAME,
      areaServed: {
        "@type": "AdministrativeArea",
        name: "محافظة السويس",
      },
      foundingLocation: {
        "@type": "Place",
        name: "السويس، مصر",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="min-h-screen">
        <AboutHero />
        <AboutStory />
        <AboutFeatures />
        <AboutValues />
        <AboutSuezPride />
        <AboutCta />
      </div>
    </>
  );
}
