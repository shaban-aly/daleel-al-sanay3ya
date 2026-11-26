import {
  Wrench,
  Zap,
  Hammer,
  Paintbrush,
  Fan,
  Cpu,
  Car,
  Sparkles,
  Flame,
  Shield,
  Tv,
  Layers,
  Scissors,
  Truck,
  Droplet,
  Key,
  type LucideIcon,
} from "lucide-react";

export type CategoryIconKey =
  | "droplet"
  | "zap"
  | "hammer"
  | "paintbrush"
  | "fan"
  | "cpu"
  | "car"
  | "sparkles"
  | "flame"
  | "key"
  | "tv"
  | "layers"
  | "scissors"
  | "truck"
  | "shield"
  | "wrench";

const CATEGORY_ICON_COMPONENTS: Record<CategoryIconKey, LucideIcon> = {
  droplet: Droplet,
  zap: Zap,
  hammer: Hammer,
  paintbrush: Paintbrush,
  fan: Fan,
  cpu: Cpu,
  car: Car,
  sparkles: Sparkles,
  flame: Flame,
  key: Key,
  tv: Tv,
  layers: Layers,
  scissors: Scissors,
  truck: Truck,
  shield: Shield,
  wrench: Wrench,
};

/**
 * فرز صنايعية التصنيف مع كاسر تعادل حتمي بالمعرف وإعطاء أولوية الترتيب للموثقين
 */
export function sortCategoryTechnicians<
  T extends {
    id: string;
    created_at: string;
    avg_rating?: number;
    reviews_count?: number;
    is_verified?: boolean;
  }
>(technicians: T[], sort: string): T[] {
  if (sort === "rating") {
    return [...technicians].sort(
      (a, b) =>
        Number(b.avg_rating || 0) - Number(a.avg_rating || 0) ||
        Number(Boolean(b.is_verified)) - Number(Boolean(a.is_verified)) ||
        (b.reviews_count || 0) - (a.reviews_count || 0) ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
        b.id.localeCompare(a.id)
    );
  }
  return [...technicians].sort(
    (a, b) =>
      Number(Boolean(b.is_verified)) - Number(Boolean(a.is_verified)) ||
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
      b.id.localeCompare(a.id)
  );
}

/**
 * بناء رابط تصفية صفحة التصنيف مع الحفاظ على جميع المعلمات النشطة
 */
export function buildCategoryFilterUrl(
  categorySlug: string,
  state: {
    areaId?: string | null;
    sort?: string;
    query?: string | null;
    verifiedOnly?: boolean;
    page?: number;
  }
): string {
  const params = new URLSearchParams();
  if (state.areaId && state.areaId !== "all") {
    params.set("area", state.areaId);
  }
  if (state.query && state.query.trim().length > 0) {
    params.set("q", state.query.trim());
  }
  if (state.verifiedOnly) {
    params.set("verified", "1");
  }
  if (state.sort && state.sort !== "recent") {
    params.set("sort", state.sort);
  }
  if (state.page && state.page > 1) {
    params.set("page", String(state.page));
  }
  const qs = params.toString();
  return qs ? `/categories/${categorySlug}?${qs}` : `/categories/${categorySlug}`;
}

/**
 * تحديد مفتاح الأيقونة المناسبة للمهنة بناءً على اسمها أو الرمز أو الـ slug
 */
export function getCategoryIconKey(
  icon?: string | null,
  slug?: string,
  name?: string
): CategoryIconKey {
  const key = `${icon || ""} ${slug || ""} ${name || ""}`.toLowerCase();

  if (key.includes("plumb") || key.includes("سباك") || key.includes("صحي") || key.includes("water") || key.includes("droplet")) {
    return "droplet";
  }
  if (key.includes("electr") || key.includes("كهرب") || key.includes("zap") || key.includes("power")) {
    return "zap";
  }
  if (key.includes("carpen") || key.includes("نجار") || key.includes("wood") || key.includes("hammer")) {
    return "hammer";
  }
  if (key.includes("paint") || key.includes("نقاش") || key.includes("دهان") || key.includes("ديكور")) {
    return "paintbrush";
  }
  if (key.includes("hvac") || key.includes("تكييف") || key.includes("تبريد") || key.includes("fan") || key.includes("air")) {
    return "fan";
  }
  if (key.includes("appliance") || key.includes("غسال") || key.includes("أجهز") || key.includes("ثلاج") || key.includes("cpu")) {
    return "cpu";
  }
  if (key.includes("mechanic") || key.includes("سيار") || key.includes("ميكانيك") || key.includes("car") || key.includes("auto")) {
    return "car";
  }
  if (key.includes("clean") || key.includes("نظاف") || key.includes("سجاد") || key.includes("sparkles")) {
    return "sparkles";
  }
  if (key.includes("weld") || key.includes("لحام") || key.includes("حداد") || key.includes("metal") || key.includes("flame") || key.includes("حديد")) {
    return "flame";
  }
  if (key.includes("lock") || key.includes("كالون") || key.includes("أقفال") || key.includes("مفتاح") || key.includes("key")) {
    return "key";
  }
  if (key.includes("satellite") || key.includes("دش") || key.includes("تلفزيون") || key.includes("شاش") || key.includes("tv")) {
    return "tv";
  }
  if (key.includes("tile") || key.includes("بلاط") || key.includes("سيراميك") || key.includes("رخام") || key.includes("ألوميتال") || key.includes("layers")) {
    return "layers";
  }
  if (key.includes("upholstery") || key.includes("تنجيد") || key.includes("ستائر") || key.includes("خياط") || key.includes("scissors")) {
    return "scissors";
  }
  if (key.includes("moving") || key.includes("نقل") || key.includes("عفش") || key.includes("truck")) {
    return "truck";
  }
  if (key.includes("security") || key.includes("كاميرات") || key.includes("إنذار") || key.includes("shield")) {
    return "shield";
  }

  return "wrench";
}

export function getCategoryIcon(icon?: string | null, slug?: string, name?: string): LucideIcon {
  return CATEGORY_ICON_COMPONENTS[getCategoryIconKey(icon, slug, name)];
}
