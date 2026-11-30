"use client";

import * as React from "react";
import { ShieldCheck, Pin, PinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { SidebarNav } from "./SidebarNav";
import { SidebarFooter } from "./SidebarFooter";

export interface SidebarProps {
  defaultPinned?: boolean;
  adminEmail?: string;
  adminName?: string;
  onSignOut?: () => void | Promise<void>;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  defaultPinned = true,
  adminEmail,
  adminName,
  onSignOut,
  className,
}) => {
  const [isPinned, setIsPinned] = React.useState(defaultPinned);
  const [isHovered, setIsHovered] = React.useState(false);

  const isExpanded = isPinned || isHovered;

  const handleTogglePin = () => {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    if (typeof document !== "undefined") {
      document.cookie = `admin_sidebar_pinned=${nextPinned ? "true" : "false"}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  const handleMouseEnter = () => {
    if (!isPinned) {
      setIsHovered(true);
    }
  };

  const handleMouseLeave = () => {
    if (!isPinned) {
      setIsHovered(false);
    }
  };

  return (
    <aside
      className={cn(
        "hidden md:block sticky top-0 h-dvh shrink-0 select-none z-30 transition-[width] duration-200 ease-in-out",
        isPinned ? "w-64" : "w-[72px]",
        className
      )}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      aria-label="شريط التنقل الجانبي للإدارة"
    >
      <div
        className={cn(
          "h-full bg-elevated border-e border-border flex flex-col justify-between overflow-y-auto overscroll-contain transition-[width,box-shadow,padding] duration-200 ease-in-out",
          isPinned
            ? "relative w-64 p-4 shadow-none"
            : cn(
                "absolute inset-y-0 start-0 z-40",
                isHovered ? "w-64 p-4 shadow-xl" : "w-[72px] p-3 shadow-none"
              )
        )}
      >
        {/* الجزء العلوي: الشعار وروابط التنقل */}
        <div className="space-y-6">
          <div
            className={cn(
              "flex items-center",
              isExpanded
                ? "justify-between gap-3 px-1 py-1"
                : "justify-center py-1"
            )}
          >
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="size-10 rounded-xl bg-accent text-on-accent flex items-center justify-center font-bold shadow-xs shrink-0">
                <ShieldCheck className="size-6" aria-hidden="true" />
              </div>
              {isExpanded && (
                <div className="overflow-hidden whitespace-nowrap">
                  <p className="text-base font-bold leading-tight text-foreground truncate">
                    دليل الصنايعية
                  </p>
                  <p className="text-xs text-muted-foreground font-medium truncate">
                    لوحة الإدارة
                  </p>
                </div>
              )}
            </div>

            {isExpanded && (
              <button
                type="button"
                onClick={handleTogglePin}
                className="min-h-11 min-w-11 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-popover border border-transparent hover:border-border transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                title={isPinned ? "طيّ القائمة" : "تثبيت القائمة"}
                aria-label={isPinned ? "طيّ القائمة" : "تثبيت القائمة"}
              >
                {isPinned ? (
                  <Pin className="size-4" aria-hidden="true" />
                ) : (
                  <PinOff className="size-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          <SidebarNav isExpanded={isExpanded} />
        </div>

        {/* الجزء السفلي */}
        <SidebarFooter
          isExpanded={isExpanded}
          adminEmail={adminEmail}
          adminName={adminName}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
};
