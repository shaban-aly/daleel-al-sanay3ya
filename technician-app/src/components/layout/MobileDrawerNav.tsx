"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useTechSession } from "@/features/auth/hooks/useTechSession";
import { DrawerPwaInstallCard } from "./DrawerPwaInstallCard";

export interface MobileDrawerNavProps {
  clientAppUrl: string;
  onNavigate: () => void;
}

const SECTION_LINKS = [
  {
    href: "/#benefits",
    sectionId: "benefits",
    label: "المزايا وخصوصية البطاقة",
    Icon: ShieldCheck,
  },
  {
    href: "/#steps",
    sectionId: "steps",
    label: "كيف تبدأ في 3 خطوات",
    Icon: ListChecks,
  },
  {
    href: "/#plans",
    sectionId: "plans",
    label: "الباقات والأسعار",
    Icon: CreditCard,
  },
  {
    href: "/#faq",
    sectionId: "faq",
    label: "الأسئلة الشائعة",
    Icon: HelpCircle,
  },
] as const;

/**
 * محتوى روابط الأقسام والحساب وتثبيت التطبيق داخل قائمة الموبايل
 */
export function MobileDrawerNav({
  clientAppUrl,
  onNavigate,
}: MobileDrawerNavProps) {
  const pathname = usePathname();
  const { isAuthenticated } = useTechSession();

  const handleSectionClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    onNavigate();
    if (pathname === "/") {
      event.preventDefault();
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      window.requestAnimationFrame(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start",
          });
          window.history.replaceState(null, "", `/#${sectionId}`);
        }
      });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
      <nav aria-label="أقسام الصفحة" className="space-y-1.5">
        <p className="px-1 pb-1 text-xs font-bold text-muted-foreground">
          أقسام الصفحة
        </p>
        {SECTION_LINKS.map(({ href, sectionId, label, Icon }) => (
          <Link
            key={sectionId}
            href={href}
            onClick={(event) => handleSectionClick(event, sectionId)}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Icon
              className="size-4 shrink-0 text-accent-text"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="space-y-2.5 border-t border-border pt-4">
        <p className="px-1 text-xs font-bold text-muted-foreground">
          روابط المنصة والحساب
        </p>

        <a
          href={clientAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border-strong bg-elevated px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>تصفح الدليل العام</span>
          <ArrowUpRight
            className="size-4 shrink-0 text-accent-text"
            strokeWidth={2}
            aria-hidden="true"
          />
        </a>

        {isAuthenticated ? (
          <div className="space-y-2 pt-1">
            <Link
              href="/dashboard"
              onClick={onNavigate}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <LayoutDashboard
                className="size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>لوحة التحكم</span>
            </Link>

            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-danger-text transition-colors hover:bg-danger/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
              >
                <LogOut
                  className="size-4 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>تسجيل الخروج</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            <Link
              href="/login?tab=signup"
              onClick={onNavigate}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <UserPlus
                className="size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>سجّل حسابك مجاناً</span>
            </Link>

            <Link
              href="/login"
              onClick={onNavigate}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <LogIn
                className="size-4 shrink-0 text-accent-text"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>تسجيل الدخول</span>
            </Link>
          </div>
        )}
      </div>

      <DrawerPwaInstallCard onInstalled={onNavigate} />
    </div>
  );
}
