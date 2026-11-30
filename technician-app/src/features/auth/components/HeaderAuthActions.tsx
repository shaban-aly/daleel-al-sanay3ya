"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogIn } from "lucide-react";
import { useTabNavigation } from "@/components/layout/TabNavigationContext";
import { useTechSession } from "../hooks/useTechSession";
import { HeaderSignOutButton } from "./HeaderSignOutButton";

/**
 * أزرار الهيدر المتكيفة مع حالة جلسة الصنايعي دون إبطال كاش الصفحة الرئيسية
 */
export function HeaderAuthActions() {
  const pathname = usePathname();
  const { isAuthenticated } = useTechSession();
  const { navigate } = useTabNavigation();

  const handleNavigate = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    navigate(href);
  };

  const isPrivateRoute =
    pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding");
  const isLoginRoute = pathname === "/login";
  const isDashboardRoute = pathname.startsWith("/dashboard");

  if (isAuthenticated) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {!isDashboardRoute && (
          <Link
            href="/dashboard"
            onClick={(event) => handleNavigate(event, "/dashboard")}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-on-accent whitespace-nowrap transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <LayoutDashboard
              className="size-4 shrink-0 hidden sm:block"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>لوحة التحكم</span>
          </Link>
        )}
        <HeaderSignOutButton />
      </div>
    );
  }

  if (isPrivateRoute || isLoginRoute) {
    return null;
  }

  return (
    <Link
      href="/login"
      onClick={(event) => handleNavigate(event, "/login")}
      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-foreground whitespace-nowrap transition-colors hover:bg-popover hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      <LogIn
        className="size-4 shrink-0 text-accent-text hidden sm:block"
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>دخول</span>
    </Link>
  );
}
