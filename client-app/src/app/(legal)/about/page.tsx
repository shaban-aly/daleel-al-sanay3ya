import type { Metadata } from "next";
import {
  AboutHero,
  AboutStory,
  AboutFeatures,
  AboutValues,
  AboutSuezPride,
  AboutCta,
} from "@/features/about";
import { APP_NAME, APP_DESCRIPTION } from "@/lib/constants";

export const metadata: Metadata = {
  title: `عن دليل الصنايعية — منصة بأيدي شباب السويس | ${APP_NAME}`,
  description:
    "تعرف على قصة دليل الصنايعية في السويس: مبادرة شبابية مجانية تربط أهالي السويس بأمهر الحرفيين والفنيين الموثوقين بالبطاقة بدون وسيط وبدون عمولات.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `عن ${APP_NAME} في السويس`,
    description: APP_DESCRIPTION,
    url: "/about",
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="min-h-screen">
        <AboutHero />
        <AboutStory />
        <AboutFeatures />
        <AboutValues />
        <AboutSuezPride />
        <AboutCta />
      </main>
    </>
  );
}
