"use client";

import Link from "next/link";
import { Loader2, LogIn, LogOut, UserCheck } from "lucide-react";
import { useClientSession, useClientSignOut } from "@/features/client-auth";

interface DrawerProfileCardProps {
  onNavigate: () => void;
}

export function DrawerProfileCard({ onNavigate }: DrawerProfileCardProps) {
  const { user, fullName, isDeleted, isLoading } = useClientSession();
  const { signOut, isLoading: isSignOutLoading } = useClientSignOut();

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="rounded-card border border-border bg-elevated p-3.5 space-y-3 animate-pulse"
      >
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-full bg-card shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/3 rounded bg-card" />
            <div className="h-3 w-4/5 rounded bg-card" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-11 rounded-xl bg-card" />
          <div className="h-11 rounded-xl bg-card" />
        </div>
      </div>
    );
  }

  if (!user || isDeleted) {
    return (
      <div className="rounded-card border border-border bg-elevated p-3.5 space-y-2.5 text-start">
        <div className="space-y-1">
          <p className="text-sm font-bold text-foreground">
            حسابك في دليل الصنايعية
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            سجّل دخولك لتقييم الصنايعية وحفظ المفضلة على حسابك.
          </p>
        </div>
        <Link
          href="/login"
          onClick={onNavigate}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 text-xs sm:text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LogIn className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>تسجيل الدخول / حساب جديد</span>
        </Link>
      </div>
    );
  }

  const displayName = fullName?.trim() || "مستخدم دليل الصنايعية";
  const initialChar = (fullName?.trim() || user.email?.trim() || "ع").charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    onNavigate();
  };

  return (
    <div className="rounded-card border border-border bg-elevated p-3.5 space-y-3 text-start">
      <div className="flex items-center gap-3 min-w-0">
        <div
          aria-hidden="true"
          className="size-11 rounded-full bg-accent text-on-accent font-bold flex items-center justify-center shrink-0 text-base"
        >
          {initialChar}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-bold text-foreground truncate">{displayName}</p>
          {user.email && (
            <p dir="ltr" className="text-xs text-muted-foreground truncate text-start">
              {user.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/account"
          onClick={onNavigate}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-2.5 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <UserCheck className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>حسابي</span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSignOutLoading}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-card px-2.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {isSignOutLoading ? (
            <>
              <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2} aria-hidden="true" />
              <span>جاري الخروج...</span>
            </>
          ) : (
            <>
              <LogOut className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>تسجيل الخروج</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
