"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  MessageSquare,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { Skeleton } from "@/components/ui";
import { useTechSession } from "@/features/auth/hooks/useTechSession";
import { DrawerProfileCard } from "./DrawerProfileCard";
import { DrawerPwaInstallCard } from "./DrawerPwaInstallCard";
import { useTabNavigation } from "./TabNavigationContext";

export interface MobileDrawerNavProps {
  clientAppUrl: string;
  onNavigate: () => void;
}

const SECTION_LINKS = [
  { href: "/#benefits", sectionId: "benefits", label: "المزايا وخصوصية البطاقة", Icon: ShieldCheck },
  { href: "/#steps", sectionId: "steps", label: "كيف تبدأ في 3 خطوات", Icon: ListChecks },
  { href: "/#plans", sectionId: "plans", label: "الباقات والأسعار", Icon: CreditCard },
  { href: "/#faq", sectionId: "faq", label: "الأسئلة الشائعة", Icon: HelpCircle },
] as const;

const DASHBOARD_LINKS = [
  { id: "overview", href: "/dashboard", label: "نظرة عامة", Icon: LayoutDashboard },
  { id: "profile", href: "/dashboard?tab=profile", label: "تعديل بياناتي", Icon: UserCog },
  { id: "subscription", href: "/dashboard?tab=subscription", label: "الاشتراك", Icon: CreditCard },
  { id: "reviews", href: "/dashboard?tab=reviews", label: "التقييمات", Icon: MessageSquare },
] as const;

/**
 * محتوى قائمة الموبايل المتكيف بين الزائر والصنايعي المسجّل
 */
export function MobileDrawerNav({ clientAppUrl, onNavigate }: MobileDrawerNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isAuthenticated, isChecking } = useTechSession();
  const { isPending, pendingHref, navigate } = useTabNavigation();

  const rawTab = searchParams.get("tab");
  const activeTab =
    rawTab === "profile" || rawTab === "subscription" || rawTab === "reviews"
      ? rawTab
      : "overview";

  const handleSectionClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId: string
  ) => {
    if (pathname === "/") {
      onNavigate();
      event.preventDefault();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.requestAnimationFrame(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          window.history.replaceState(null, "", `/#${sectionId}`);
        }
      });
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      onNavigate();
      return;
    }
    event.preventDefault();
    navigate(href, onNavigate);
  };

  const handleDashboardTabClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    isActive: boolean
  ) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (isActive) {
      onNavigate();
      return;
    }
    navigate(href, onNavigate);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
      <DrawerProfileCard onNavigate={onNavigate} />

      {isChecking ? (
        <div aria-hidden="true" className="space-y-2 border-t border-border pt-4">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      ) : isAuthenticated ? (
        <nav aria-label="روابط لوحة التحكم" className="space-y-1.5 border-t border-border pt-4">
          <p className="px-1 pb-1 text-xs font-bold text-muted-foreground">روابط لوحة التحكم</p>
          {DASHBOARD_LINKS.map(({ id, href, label, Icon }) => {
            const isActive = pathname === "/dashboard" && activeTab === id;
            const isTabPending = isPending && pendingHref === href;
            return (
              <Link
                key={id}
                href={href}
                scroll={false}
                onClick={(event) => handleDashboardTabClick(event, href, isActive)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                  isActive ? "bg-accent text-on-accent" : "text-foreground hover:bg-elevated"
                }`}
              >
                {isTabPending ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Icon
                    className={`size-4 shrink-0 ${isActive ? "text-on-accent" : "text-accent-text"}`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      ) : (
        <nav aria-label="أقسام الصفحة" className="space-y-1.5 border-t border-border pt-4">
          <p className="px-1 pb-1 text-xs font-bold text-muted-foreground">أقسام الصفحة</p>
          {SECTION_LINKS.map(({ href, sectionId, label, Icon }) => (
            <Link
              key={sectionId}
              href={href}
              onClick={(event) => handleSectionClick(event, href, sectionId)}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Icon className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      )}

      <div className="space-y-2.5 border-t border-border pt-4">
        <p className="px-1 text-xs font-bold text-muted-foreground">روابط المنصة</p>
        <a
          href={clientAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border-strong bg-elevated px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>تصفح الدليل العام</span>
          <ArrowUpRight className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>

      <DrawerPwaInstallCard onInstalled={onNavigate} />

      {isAuthenticated && (
        <form action="/auth/signout" method="post" className="border-t border-border pt-4">
          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold text-danger-text transition-colors hover:bg-danger/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
          >
            <LogOut className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </form>
      )}
    </div>
  );
}
