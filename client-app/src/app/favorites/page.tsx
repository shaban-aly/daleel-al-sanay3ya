import type { Metadata } from "next";
import { FavoritesView } from "@/features/favorites";

export const metadata: Metadata = {
  title: "المفضلة — دليل الصنايعية",
  description: "قائمتك المحفوظة من الفنيين الموثوقين في محافظة السويس للوصول السريع والتواصل المباشر.",
};

export default function FavoritesPage() {
  return <FavoritesView />;
}
