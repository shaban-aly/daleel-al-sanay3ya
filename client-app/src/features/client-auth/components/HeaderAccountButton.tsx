"use client";

import Link from "next/link";
import { LogIn, User } from "lucide-react";
import { useClientSession } from "../hooks/useClientSession";

export function HeaderAccountButton() {
  const { user, fullName, isDeleted, isLoading } = useClientSession();

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="h-10 w-10 sm:w-24 rounded-xl bg-card border border-border animate-pulse"
      />
    );
  }

  if (!user || isDeleted) {
    return (
      <Link
        href="/login"
        aria-label="تسجيل دخول العميل"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent select-none"
      >
        <LogIn className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">دخول</span>
      </Link>
    );
  }

  const firstName = fullName ? fullName.trim().split(/\s+/)[0] : "حسابي";

  return (
    <Link
      href="/account"
      aria-label={`حسابي: ${fullName || "العميل"}`}
      className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent select-none max-w-[130px]"
    >
      <User className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
      <span className="hidden sm:inline truncate">{firstName}</span>
    </Link>
  );
}
