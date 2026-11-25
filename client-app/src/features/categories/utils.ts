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

/**
 * تحديد أيقونة مناسبة للمهنة بناءً على اسمها أو الرمز أو الـ slug
 */
export function sortCategoryTechnicians<
  T extends { created_at: string; avg_rating?: number; reviews_count?: number }
>(technicians: T[], sort: string): T[] {
  if (sort === "recent") {
    return [...technicians].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }
  if (sort === "rating") {
    return [...technicians].sort(
      (a, b) =>
        Number(b.avg_rating || 0) - Number(a.avg_rating || 0) ||
        (b.reviews_count || 0) - (a.reviews_count || 0) ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }
  return technicians;
}

export function getCategoryIcon(icon?: string | null, slug?: string, name?: string): LucideIcon {
  const key = `${icon || ""} ${slug || ""} ${name || ""}`.toLowerCase();

  if (key.includes("plumb") || key.includes("سباك") || key.includes("صحي") || key.includes("water") || key.includes("droplet")) {
    return Droplet;
  }
  if (key.includes("electr") || key.includes("كهرب") || key.includes("zap") || key.includes("power")) {
    return Zap;
  }
  if (key.includes("carpen") || key.includes("نجار") || key.includes("wood") || key.includes("hammer")) {
    return Hammer;
  }
  if (key.includes("paint") || key.includes("نقاش") || key.includes("دهان") || key.includes("ديكور")) {
    return Paintbrush;
  }
  if (key.includes("hvac") || key.includes("تكييف") || key.includes("تبريد") || key.includes("fan") || key.includes("air")) {
    return Fan;
  }
  if (key.includes("appliance") || key.includes("غسال") || key.includes("أجهز") || key.includes("ثلاج") || key.includes("cpu")) {
    return Cpu;
  }
  if (key.includes("mechanic") || key.includes("سيار") || key.includes("ميكانيك") || key.includes("car") || key.includes("auto")) {
    return Car;
  }
  if (key.includes("clean") || key.includes("نظاف") || key.includes("سجاد") || key.includes("sparkles")) {
    return Sparkles;
  }
  if (key.includes("weld") || key.includes("لحام") || key.includes("حداد") || key.includes("metal") || key.includes("flame") || key.includes("حديد")) {
    return Flame;
  }
  if (key.includes("lock") || key.includes("كالون") || key.includes("أقفال") || key.includes("مفتاح") || key.includes("key")) {
    return Key;
  }
  if (key.includes("satellite") || key.includes("دش") || key.includes("تلفزيون") || key.includes("شاش") || key.includes("tv")) {
    return Tv;
  }
  if (key.includes("tile") || key.includes("بلاط") || key.includes("سيراميك") || key.includes("رخام") || key.includes("ألوميتال") || key.includes("layers")) {
    return Layers;
  }
  if (key.includes("upholstery") || key.includes("تنجيد") || key.includes("ستائر") || key.includes("خياط") || key.includes("scissors")) {
    return Scissors;
  }
  if (key.includes("moving") || key.includes("نقل") || key.includes("عفش") || key.includes("truck")) {
    return Truck;
  }
  if (key.includes("security") || key.includes("كاميرات") || key.includes("إنذار") || key.includes("shield")) {
    return Shield;
  }

  return Wrench;
}
