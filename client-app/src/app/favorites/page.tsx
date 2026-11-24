import type { Metadata } from "next";
import { FavoritesView } from "@/features/favorites";

export const metadata: Metadata = {
  title: "المفضلة — قائمة الصنايعية المحفوظين",
  description:
    "قائمتك المفضلة من الصنايعية والحرفيين الموثوقين في السويس للوصول السريع والتواصل المباشر.",
};

export default function FavoritesPage() {
  return <FavoritesView />;
}
