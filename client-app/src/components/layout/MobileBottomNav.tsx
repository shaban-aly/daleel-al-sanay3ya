"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, Bookmark } from "lucide-react";
import { useSearchModal } from "@/features/search";
import { useFavorites } from "@/features/favorites";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isOpen: isSearchOpen, openSearch } = useSearchModal();
  const { count: favoritesCount, isReady: isFavoritesReady } = useFavorites();

  // إخفاء شريط التنقل السفلي في بروفايل الفني لمنع التداخل مع الشريط السفلي للتواصل وتجنب فخاخ إمكانية الوصول
  if (pathname.startsWith("/technicians/")) {
    return null;
  }

  const isHome = pathname === "/";
  const isCategories = pathname.startsWith("/categories") || pathname.startsWith("/category");
  const isSearchActive = pathname.startsWith("/search") || isSearchOpen;
  const isFavorites = pathname.startsWith("/favorites");

  const items = [
    {
      id: "home",
      label: "الرئيسية",
      href: "/",
      icon: Home,
      isActive: isHome,
      type: "link" as const,
      badge: null as number | null,
    },
    {
      id: "categories",
      label: "التصنيفات",
      href: "/categories",
      icon: LayoutGrid,
      isActive: isCategories,
      type: "link" as const,
      badge: null as number | null,
    },
    {
      id: "search",
      label: "البحث",
      icon: Search,
      isActive: isSearchActive,
      type: "button" as const,
      onClick: () => openSearch(),
      badge: null as number | null,
    },
    {
      id: "favorites",
      label: "المفضلة",
      href: "/favorites",
      icon: Bookmark,
      isActive: isFavorites,
      type: "link" as const,
      badge: isFavoritesReady && favoritesCount > 0 ? favoritesCount : null,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-elevated/95 backdrop-blur-md border-t border-border shadow-[var(--bar-shadow)] transition-colors duration-150 pb-[max(env(safe-area-inset-bottom),4px)]"
      aria-label="شريط التنقل السفلي للهاتف"
    >
      <div className="mx-auto grid grid-cols-4 h-16 max-w-md items-center px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;

          // زر البحث المميّز بشكل أنيق ومتناسق ضمن ارتفاع الشريط
          if (item.id === "search") {
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-label={item.label}
                className={`relative flex flex-col items-center justify-center h-full py-1 gap-1 transition-colors group cursor-pointer ${
                  active
                    ? "text-accent font-bold"
                    : "text-muted-foreground hover:text-foreground font-medium"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-px inset-x-0 mx-auto h-0.5 w-6 rounded-b-full bg-accent"
                  />
                )}
                <div
                  className={`flex items-center justify-center size-8 rounded-full transition-all duration-150 ${
                    active
                      ? "bg-accent text-on-accent shadow-xs scale-105"
                      : "bg-accent/10 text-accent group-hover:bg-accent/20 group-active:scale-95"
                  }`}
                >
                  <Search className="size-4.5 stroke-[2.3]" aria-hidden="true" />
                </div>
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          }

          // الروابط القياسية (الرئيسية، التصنيفات، وعن الدليل)
          return (
            <Link
              key={item.id}
              href={item.href!}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center h-full py-1 gap-1 transition-colors ${
                active
                  ? "text-accent font-bold"
                  : "text-muted-foreground hover:text-foreground font-medium"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute -top-px inset-x-0 mx-auto h-0.5 w-6 rounded-b-full bg-accent"
                />
              )}
              <div className="relative">
                <Icon
                  className={`size-5 shrink-0 transition-transform duration-150 ${
                    active ? "scale-110" : ""
                  }`}
                  strokeWidth={active ? 2.4 : 2}
                  aria-hidden="true"
                />
                {item.badge !== null && item.badge > 0 && (
                  <span
                    dir="ltr"
                    aria-hidden="true"
                    className="absolute -top-1.5 -end-2.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent shadow-xs tabular-nums"
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
