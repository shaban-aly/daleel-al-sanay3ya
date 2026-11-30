"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { ThemeToggle } from "../ThemeToggle";
import { cn } from "@/lib/utils";

export interface SidebarFooterProps {
  isExpanded: boolean;
  adminEmail?: string;
  adminName?: string;
  onSignOut?: () => void | Promise<void>;
  className?: string;
}

export const SidebarFooter: React.FC<SidebarFooterProps> = ({
  isExpanded,
  adminEmail = "",
  adminName = "مدير النظام",
  onSignOut,
  className,
}) => {
  const [isLoggingOut, startTransition] = React.useTransition();

  const handleSignOut = () => {
    if (onSignOut) {
      startTransition(async () => {
        await onSignOut();
      });
    }
  };

  return (
    <div className={cn("pt-4 border-t border-border space-y-3 shrink-0", className)}>
      {/* تبديل الثيم */}
      {isExpanded ? (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">المظهر</span>
          <ThemeToggle showLabel={false} />
        </div>
      ) : (
        <div className="flex justify-center">
          <ThemeToggle showLabel={false} className="size-11 min-w-11 min-h-11 p-0 flex items-center justify-center" />
        </div>
      )}

      {/* بيانات الأدمن */}
      {isExpanded ? (
        <div className="p-3 rounded-xl bg-card border border-border text-start space-y-1">
          <p className="text-sm font-bold text-foreground truncate">{adminName}</p>
          <p className="text-xs text-muted-foreground truncate" dir="ltr" title={adminEmail}>
            {adminEmail}
          </p>
        </div>
      ) : (
        <div
          className="size-11 mx-auto rounded-xl bg-card border border-border flex items-center justify-center text-xs font-bold text-foreground select-none"
          title={`${adminName} (${adminEmail})`}
          aria-label={adminName}
        >
          {adminName ? adminName.charAt(0) : "م"}
        </div>
      )}

      {/* زر تسجيل الخروج */}
      {isExpanded ? (
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
          className="group w-full min-h-11 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-danger/10 border border-danger/30 text-foreground hover:bg-danger hover:text-on-danger transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <LogOut className="size-4 text-danger group-hover:text-on-danger shrink-0 transition-colors" aria-hidden="true" />
          <span className="whitespace-nowrap">{isLoggingOut ? "جاري الخروج…" : "تسجيل الخروج"}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
          title="تسجيل الخروج"
          aria-label="تسجيل الخروج"
          className="group size-11 min-w-11 min-h-11 mx-auto flex items-center justify-center rounded-xl bg-danger/10 border border-danger/30 text-foreground hover:bg-danger hover:text-on-danger transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <LogOut className="size-5 text-danger group-hover:text-on-danger shrink-0 transition-colors" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
