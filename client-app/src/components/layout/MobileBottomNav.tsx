"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, UserPlus } from "lucide-react";
import { getTechnicianPortalUrl } from "@/lib/constants";

export function MobileBottomNav() {
  const pathname = usePathname();
  const portalUrl = getTechnicianPortalUrl();

  const isHome = pathname === "/";
  const isCategories = pathname.startsWith("/categories") || pathname.startsWith("/category");

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-elevated/95 backdrop-blur-md border-t border-border shadow-[var(--bar-shadow)] transition-colors duration-150"
      aria-label="شريط التنقل السفلي للهاتف"
    >
      <div className="mx-auto grid grid-cols-3 h-16 max-w-lg items-center px-2">
        {/* رابط الرئيسية */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 py-1 transition-colors ${
            isHome
              ? "text-accent font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
          aria-current={isHome ? "page" : undefined}
        >
          <Home className="size-5 shrink-0" strokeWidth={isHome ? 2.4 : 2} aria-hidden="true" />
          <span className="text-[11px] leading-none">الرئيسية</span>
        </Link>

        {/* رابط التصنيفات */}
        <Link
          href="/categories"
          className={`flex flex-col items-center justify-center gap-1 py-1 transition-colors ${
            isCategories
              ? "text-accent font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
          aria-current={isCategories ? "page" : undefined}
        >
          <LayoutGrid className="size-5 shrink-0" strokeWidth={isCategories ? 2.4 : 2} aria-hidden="true" />
          <span className="text-[11px] leading-none">التصنيفات</span>
        </Link>

        {/* رابط بوابة الصنايعية */}
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-1 py-1 text-muted-foreground hover:text-foreground font-medium transition-colors"
          aria-label="انضم كصنايعي (يفتح في نافذة جديدة)"
        >
          <UserPlus className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-[11px] leading-none">انضم كصنايعي</span>
        </a>
      </div>
    </nav>
  );
}
