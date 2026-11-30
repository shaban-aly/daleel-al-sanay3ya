"use client";

import { usePathname } from "next/navigation";

const LANDING_ANCHORS = [
  { href: "#benefits", label: "المزايا" },
  { href: "#steps", label: "الخطوات" },
  { href: "#plans", label: "الباقات" },
  { href: "#faq", label: "الأسئلة" },
] as const;

/**
 * روابط التنقل السريع لأقسام الصفحة التعريفية على الشاشات الكبيرة فقط
 */
export function HeaderLandingNav() {
  const pathname = usePathname();
  if (pathname !== "/") return null;

  return (
    <nav
      aria-label="أقسام الصفحة"
      className="hidden lg:flex items-center gap-5 text-sm font-semibold text-muted-foreground"
    >
      {LANDING_ANCHORS.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="rounded-lg px-1.5 py-1 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
