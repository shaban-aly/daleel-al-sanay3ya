import type { Metadata } from "next";
import { LegalPage, privacyPolicy } from "@/features/legal";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `سياسة الخصوصية — ${APP_NAME}`,
  description:
    "تعرف على سياسة الخصوصية في دليل الصنايعية بمحافظة السويس وكيف نحمي بيانات الفنيين والمستخدمين بشفافية تامة وبدون أي بيع للبيانات.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return <LegalPage doc={privacyPolicy} />;
}
