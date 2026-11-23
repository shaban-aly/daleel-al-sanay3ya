"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

export interface SidebarNavProps {
  isExpanded: boolean;
  onItemClick?: () => void;
  className?: string;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  isExpanded,
  onItemClick,
  className,
}) => {
  const pathname = usePathname();

  const isItemActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <nav
      className={cn("space-y-1.5", className)}
      aria-label="روابط لوحة الإدارة"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            aria-current={active ? "page" : undefined}
            title={!isExpanded ? item.label : undefined}
            className={cn(
              "flex items-center rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
              isExpanded
                ? "px-3.5 py-3 gap-3 justify-start"
                : "size-11 mx-auto justify-center p-0",
              active
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-popover"
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            <span
              className={cn(
                "whitespace-nowrap overflow-hidden transition-all duration-200 truncate",
                isExpanded
                  ? "opacity-100 max-w-xs"
                  : "opacity-0 max-w-0 pointer-events-none"
              )}
            >
              {item.label}
            </span>
            {item.badge !== undefined && isExpanded && (
              <span className="ms-auto px-2 py-0.5 rounded-full text-xs font-bold bg-card text-foreground border border-border">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
};
