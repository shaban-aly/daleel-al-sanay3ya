import type { Metadata } from "next";
import { LegalPage, termsOfService } from "@/features/legal";

export const metadata: Metadata = {
  title: "الشروط والأحكام وضوابط الاستخدام",
  description:
    "اتفاقية وشروط استخدام دليل الصنايعية في السويس، وضوابط التعامل المباشر والتحقق من الحسابات بدون وسطاء وبلا عمولات.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return <LegalPage doc={termsOfService} />;
}
