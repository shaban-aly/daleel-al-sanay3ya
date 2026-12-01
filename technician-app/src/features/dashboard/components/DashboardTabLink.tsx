"use client";

import Link from "next/link";
import { CreditCard, LayoutDashboard, Loader2, MessageSquare, UserCog } from "lucide-react";
import { useTabNavigation } from "@/components/layout/TabNavigationContext";
import type { DashboardTab } from "../types";

export interface DashboardTabLinkProps {
  tabId: DashboardTab;
  href: string;
  label: string;
  isActive: boolean;
  variant: "mobile" | "desktop";
  showDot?: boolean;
  dotColor?: string;
  mobileBadgeText?: string;
}

const TAB_ICONS: Record<DashboardTab, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  overview: LayoutDashboard,
  profile: UserCog,
  subscription: CreditCard,
  reviews: MessageSquare,
};

/**
 * رابط تبويب لوحة التحكم مع مؤشر تحميل فوري عبر TabNavigationContext
 */
export function DashboardTabLink({
  tabId,
  href,
  label,
  isActive,
  variant,
  showDot = false,
  dotColor = "bg-warning",
  mobileBadgeText,
}: DashboardTabLinkProps) {
  const { isPending, pendingHref, navigate } = useTabNavigation();
  const Icon = TAB_ICONS[tabId];
  const isTabPending = isPending && pendingHref === href;

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (!isActive) navigate(href);
  };

  const iconNode = isTabPending
    ? <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
    : <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;

  if (variant === "mobile") {
    return (
      <Link
        href={href}
        scroll={false}
        onClick={handleClick}
        aria-current={isActive ? "page" : undefined}
        aria-label={label}
        title={label}
        className={`relative inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-[background-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
          isActive
            ? "flex-1 min-w-0 px-3 bg-accent text-on-accent shadow-xs"
            : "shrink-0 min-w-11 px-2.5 sm:px-3.5 text-muted-foreground hover:text-foreground hover:bg-card"
        }`}
      >
        {iconNode}
        <span className={isActive ? "truncate" : "sr-only sm:not-sr-only"}>{label}</span>
        {!isActive && mobileBadgeText ? (
          <span className="inline-flex items-center rounded-full border border-warning/40 bg-warning/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-warning-text">
            {mobileBadgeText}
          </span>
        ) : (
          showDot && (
            <span className={isActive ? "size-2 rounded-full shrink-0 bg-on-accent" : `absolute top-1.5 end-1.5 size-2 rounded-full ${dotColor}`} aria-hidden="true" />
          )
        )}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      scroll={false}
      onClick={handleClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
        isActive ? "bg-accent text-on-accent" : "text-foreground hover:bg-elevated"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        {iconNode}
        <span>{label}</span>
      </span>
      {showDot && <span className={`size-2.5 rounded-full shrink-0 ${dotColor}`} aria-hidden="true" />}
    </Link>
  );
}
