import type { LucideIcon } from "lucide-react";
import type { ActionResult } from "@/lib/actions";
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
  ShieldCheck,
  Tv,
  Layers,
} from "lucide-react";

export type { ActionResult };

/**
 * بيانات المهنة المرجعية
 */
export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  technician_title: string | null;
  plural_title: string | null;
  short_name: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  technicians_count?: number;
}

/**
 * بيانات المنطقة الجغرافية
 */
export interface Area {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  technicians_count?: number;
}

/**
 * مدخلات نموذج إضافة وتعديل المهنة
 */
export interface CategoryInput {
  name: string;
  slug?: string;
  icon?: string | null;
  technician_title?: string | null;
  plural_title?: string | null;
  short_name?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

/**
 * مدخلات نموذج إضافة وتعديل المنطقة
 */
export interface AreaInput {
  name: string;
  slug?: string;
  sort_order?: number;
  is_active?: boolean;
}

/**
 * نوع التنبيه الإشعاري للمستخدم
 */
export interface TaxonomyFeedback {
  type: "success" | "error";
  message: string;
}

/**
 * بيانات أيقونة المهنة السريعة
 */
export interface TradeIconItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

/**
 * الخصائص المستلمة لمكون إدارة المهن والمناطق
 */
export interface TaxonomyManagerProps {
  initialCategories: Category[];
  initialAreas: Area[];
  initialTab?: "categories" | "areas";
  initialStatus?: "all" | "active" | "inactive";
  initialQuery?: string;
  initialModal?: string | null;
  initialModalId?: string | null;
}

/**
 * قائمة بأشهر أيقونات المهن الشائعة للاختيار السريع
 */
export const COMMON_TRADE_ICONS: TradeIconItem[] = [
  { id: "wrench", label: "سباكة / صيانة", icon: Wrench },
  { id: "zap", label: "كهرباء", icon: Zap },
  { id: "hammer", label: "نجارة", icon: Hammer },
  { id: "paintbrush", label: "نقاشة ودهانات", icon: Paintbrush },
  { id: "fan", label: "تكييف وتبريد", icon: Fan },
  { id: "cpu", label: "أجهزة منزلية", icon: Cpu },
  { id: "car", label: "ميكانيكا وسيارات", icon: Car },
  { id: "sparkles", label: "نظافة وخدمات", icon: Sparkles },
  { id: "flame", label: "غاز وشعلات", icon: Flame },
  { id: "shield", label: "أمن وكاميرات", icon: ShieldCheck },
  { id: "tv", label: "دش ورسيفر", icon: Tv },
  { id: "layers", label: "ألوميتال وزجاج", icon: Layers },
];

/**
 * دالة استرجاع مكون الأيقونة المناسب لاسم الأيقونة المخزن
 */
export function getCategoryIconComponent(iconName: string | null): LucideIcon {
  if (!iconName) return Wrench;
  const match = COMMON_TRADE_ICONS.find(
    (i) => i.id.toLowerCase() === iconName.toLowerCase()
  );
  return match ? match.icon : Wrench;
}
