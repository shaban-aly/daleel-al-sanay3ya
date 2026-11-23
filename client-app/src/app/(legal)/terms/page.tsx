import type { Metadata } from "next";
import { LegalPage, termsOfService } from "@/features/legal";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `الشروط والأحكام — ${APP_NAME}`,
  description:
    "اتفاقية وشروط استخدام دليل الصنايعية في السويس، وضوابط التعامل المباشر والتوثيق ببطاقة الرقم القومي بدون وسطاء وبلا عمولات.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return <LegalPage doc={termsOfService} />;
}
