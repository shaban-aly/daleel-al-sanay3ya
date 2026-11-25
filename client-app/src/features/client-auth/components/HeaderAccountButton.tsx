"use client";

import Link from "next/link";
import { LogIn, User } from "lucide-react";
import { useClientSession } from "../hooks/useClientSession";

export function HeaderAccountButton() {
  const { user, fullName, profileCompleted, isDeleted, isLoading } =
    useClientSession();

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
        className="inline-flex min-h-10 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent select-none"
      >
        <LogIn className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">دخول</span>
      </Link>
    );
  }

  const targetHref = profileCompleted ? "/account" : "/complete-profile";
  const firstName = fullName ? fullName.trim().split(/\s+/)[0] : "حسابي";

  return (
    <Link
      href={targetHref}
      aria-label={
        profileCompleted ? `حسابي: ${fullName || "العميل"}` : "إكمال بيانات الحساب"
      }
      className="relative inline-flex min-h-10 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent select-none max-w-[130px]"
    >
      <User className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
      <span className="hidden sm:inline truncate">{firstName}</span>
      {!profileCompleted && (
        <span
          title="يرجى إكمال بيانات الحساب"
          className="absolute -top-1 -end-1 size-2.5 rounded-full bg-warning ring-2 ring-elevated"
        />
      )}
    </Link>
  );
}
