import type { Metadata } from "next";
import { LegalPage, privacyPolicy } from "@/features/legal";

const PRIVACY_TITLE = "سياسة الخصوصية وحماية البيانات";
const PRIVACY_DESCRIPTION =
  "تعرف على سياسة الخصوصية في دليل الصنايعية بمحافظة السويس وكيف نحمي بيانات الفنيين والمستخدمين بشفافية تامة وبدون أي بيع للبيانات.";

export const metadata: Metadata = {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESCRIPTION,
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: PRIVACY_TITLE,
    description: PRIVACY_DESCRIPTION,
    url: "/privacy",
  },
  twitter: {
    card: "summary_large_image",
    title: PRIVACY_TITLE,
    description: PRIVACY_DESCRIPTION,
  },
};

export default function PrivacyPage() {
  return <LegalPage doc={privacyPolicy} />;
}
