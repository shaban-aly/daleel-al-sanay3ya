import type { Metadata } from "next";
import { LegalPage, termsOfService } from "@/features/legal";

const TERMS_TITLE = "الشروط والأحكام وضوابط الاستخدام";
const TERMS_DESCRIPTION =
  "اتفاقية وشروط استخدام دليل الصنايعية في السويس، وضوابط التعامل المباشر والتحقق من الحسابات بدون وسطاء وبلا عمولات.";

export const metadata: Metadata = {
  title: TERMS_TITLE,
  description: TERMS_DESCRIPTION,
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: TERMS_TITLE,
    description: TERMS_DESCRIPTION,
    url: "/terms",
  },
  twitter: {
    card: "summary_large_image",
    title: TERMS_TITLE,
    description: TERMS_DESCRIPTION,
  },
};

export default function TermsPage() {
  return <LegalPage doc={termsOfService} />;
}
