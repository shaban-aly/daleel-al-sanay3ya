import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Receipt,
  Layers,
  MessageSquare,
  ClipboardList,
  Star,
  Settings,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export const navItems: NavItem[] = [
  {
    label: "الرئيسية",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "الصنايعية والتوثيق",
    href: "/technicians",
    icon: Users,
  },
  {
    label: "الاشتراكات والإيصالات",
    href: "/subscriptions",
    icon: Receipt,
  },
  {
    label: "المهن والمناطق",
    href: "/taxonomy",
    icon: Layers,
  },
  {
    label: "رسائل التواصل",
    href: "/messages",
    icon: MessageSquare,
  },
  {
    label: "طلبات الفنيين",
    href: "/service-requests",
    icon: ClipboardList,
  },
  {
    label: "التقييمات",
    href: "/reviews",
    icon: Star,
  },
  {
    label: "العملاء",
    href: "/users",
    icon: UserCheck,
  },
  {
    label: "الإعدادات والباقات",
    href: "/settings",
    icon: Settings,
  },
];
