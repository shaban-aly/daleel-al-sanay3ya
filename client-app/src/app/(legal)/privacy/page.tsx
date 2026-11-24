import type { Metadata } from "next";
import { LegalPage, privacyPolicy } from "@/features/legal";

export const metadata: Metadata = {
  title: "سياسة الخصوصية وحماية البيانات",
  description:
    "تعرف على سياسة الخصوصية في دليل الصنايعية بمحافظة السويس وكيف نحمي بيانات الفنيين والمستخدمين بشفافية تامة وبدون أي بيع للبيانات.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return <LegalPage doc={privacyPolicy} />;
}
