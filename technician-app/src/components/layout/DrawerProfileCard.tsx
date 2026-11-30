"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft, LogIn, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { useTechSession } from "@/features/auth/hooks/useTechSession";
import { buildAvatarUrl } from "@/lib/storage";
import { useTabNavigation } from "./TabNavigationContext";

export interface DrawerProfileCardProps {
  onNavigate: () => void;
}

/**
 * بطاقة الملف الشخصي للمسجّل أو الترحيب للزائر في أعلى قائمة الموبايل
 */
export function DrawerProfileCard({ onNavigate }: DrawerProfileCardProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { navigate } = useTabNavigation();
  const { isAuthenticated, isChecking, profile } = useTechSession();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const currentSearch = searchParams.toString();
  const currentHref = currentSearch ? `${pathname}?${currentSearch}` : pathname;

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (currentHref === href) {
      onNavigate();
      return;
    }
    navigate(href, onNavigate);
  };

  if (isChecking) {
    return (
      <div aria-hidden="true" className="rounded-[var(--radius-card)] border border-border bg-elevated p-3.5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full bg-card shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4 bg-card" />
            <Skeleton className="h-3 w-1/2 bg-card" />
          </div>
        </div>
      </div>
    );
  }

  if (isAuthenticated && profile) {
    const displayName = profile.fullName?.trim() || "صنايعي مسجل";
    const initialChar = displayName.charAt(0) || "ص";
    const avatarSrc = buildAvatarUrl(profile.avatarUrl);
    const showImage = Boolean(avatarSrc && failedSrc !== avatarSrc);
    const hasTaxonomy = Boolean(profile.categoryName || profile.areaName);
    const taxonomyText = `${profile.categoryName ?? "مهنة غير محددة"} • ${profile.areaName ?? "منطقة غير محددة"}`;

    return (
      <section aria-label="ملف حسابك" className="rounded-[var(--radius-card)] border border-border bg-elevated p-3.5 space-y-3 text-start">
        <div className="flex items-center gap-3 min-w-0">
          {showImage && avatarSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={avatarSrc}
              alt={displayName}
              width={48}
              height={48}
              onError={() => setFailedSrc(avatarSrc)}
              className="size-12 shrink-0 rounded-full border border-border-strong object-cover bg-card"
            />
          ) : (
            <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border-strong bg-accent text-base font-bold text-on-accent select-none">
              {initialChar}
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-bold text-foreground truncate">{displayName}</p>
            {profile.hasTechnicianRecord && hasTaxonomy ? (
              <p className="text-xs font-semibold text-muted-foreground truncate">{taxonomyText}</p>
            ) : profile.email ? (
              <p dir="ltr" className="text-xs font-semibold text-muted-foreground truncate text-start">
                {profile.email}
              </p>
            ) : null}
          </div>
        </div>

        {!profile.hasTechnicianRecord && (
          <Link
            href="/onboarding"
            onClick={(event) => handleLinkClick(event, "/onboarding")}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>إكمال بيانات الحساب</span>
            <ArrowLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        )}
      </section>
    );
  }

  return (
    <section aria-label="حساب الصنايعي" className="rounded-[var(--radius-card)] border border-border bg-elevated p-3.5 space-y-3 text-start">
      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">انضم لبوابة الصنايعية</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          سجّل حسابك أو ادخل لإدارة ملفك وظهورك في دليل السويس.
        </p>
      </div>
      <div className="space-y-2">
        <Link
          href="/login?tab=signup"
          onClick={(event) => handleLinkClick(event, "/login?tab=signup")}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <UserPlus className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>سجّل حسابك مجاناً</span>
        </Link>
        <Link
          href="/login"
          onClick={(event) => handleLinkClick(event, "/login")}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <LogIn className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>تسجيل الدخول</span>
        </Link>
      </div>
    </section>
  );
}
