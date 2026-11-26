"use client";

import { LogOut } from "lucide-react";
import { useTechSession } from "../hooks/useTechSession";

export function HeaderSignOutButton() {
  const { isAuthenticated } = useTechSession();

  if (!isAuthenticated) {
    return null;
  }

  return (
    <form action="/auth/signout" method="post">
      <button
        type="submit"
        aria-label="تسجيل الخروج"
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-3 py-2 text-xs sm:text-sm font-semibold text-danger-text transition-colors hover:bg-danger/10 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
      >
        <LogOut className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">خروج</span>
      </button>
    </form>
  );
}
