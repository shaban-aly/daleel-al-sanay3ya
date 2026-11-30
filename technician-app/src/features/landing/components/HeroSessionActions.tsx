"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { useTechSession } from "@/features/auth/hooks/useTechSession";

/**
 * أزرار الدعوة للإجراء في قسم الهيرو بحالة ضيف ثابتة في ISR وتبديل تلقائي عند تسجيل الدخول
 */
export function HeroSessionActions() {
  const { isAuthenticated, isChecking } = useTechSession();
  const showDashboardCta = !isChecking && isAuthenticated;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
        {showDashboardCta ? (
          <Link
            href="/dashboard"
            className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm sm:text-base font-bold text-on-accent shadow-card transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <LayoutDashboard className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>انتقل إلى لوحة التحكم</span>
          </Link>
        ) : (
          <>
            <Link
              href="/login?tab=signup"
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm sm:text-base font-bold text-on-accent shadow-card transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>سجّل حسابك مجاناً الآن</span>
              <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>

            <Link
              href="/login"
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-xl border border-border-strong bg-card px-5 py-3 text-sm sm:text-base font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              عندك حساب؟ تسجيل الدخول
            </Link>
          </>
        )}

        <a
          href="#plans"
          className="inline-flex min-h-11 items-center justify-center sm:justify-start px-1 text-sm font-semibold text-accent-text hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-lg"
        >
          شوف باقات الاشتراك والأسعار
        </a>
      </div>
    </div>
  );
}
