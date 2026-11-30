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

const ABOUT_TITLE = "عن دليل الصنايعية — منصة بأيدي شباب السويس";
const ABOUT_DESCRIPTION =
  "تعرف على قصة دليل الصنايعية في السويس: مبادرة شبابية مجانية تربط أهالي السويس بأمهر الحرفيين والفنيين المعتمدين بدون وسيط وبدون عمولات.";

export const metadata: Metadata = {
  title: ABOUT_TITLE,
  description: ABOUT_DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    url: "/about",
  },
  twitter: {
    card: "summary_large_image",
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
  },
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
