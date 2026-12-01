import Link from "next/link";
import { ShieldCheck, UserPlus } from "lucide-react";
import { getTechnicianPortalUrl, APP_NAME } from "@/lib/constants";
import { HeaderSearchButton } from "@/features/search";
import { ClientMobileDrawer } from "./ClientMobileDrawer";
import { TechnicianPortalLink } from "./TechnicianPortalLink";
import { ThemeToggle } from "./ThemeToggle";
function NavLinks() {
  return (
    <nav
      className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-semibold text-muted-foreground"
      aria-label="التنقل الرئيسي"
    >
      <Link
        href="/"
        className="transition-colors hover:text-foreground hover:underline decoration-accent underline-offset-8"
      >
        الرئيسية
      </Link>
      <Link
        href="/categories"
        className="transition-colors hover:text-foreground hover:underline decoration-accent underline-offset-8"
      >
        التصنيفات
      </Link>
      <Link
        href="/favorites"
        className="transition-colors hover:text-foreground hover:underline decoration-accent underline-offset-8"
      >
        المفضلة
      </Link>
      <Link
        href="/about"
        className="transition-colors hover:text-foreground hover:underline decoration-accent underline-offset-8"
      >
        عن الدليل
      </Link>
    </nav>
  );
}
export function Header() {
  const portalUrl = getTechnicianPortalUrl();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-elevated/95 backdrop-blur-md transition-colors duration-150">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 gap-3">
        {/* الشعار واسم المنصة */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-foreground hover:opacity-95 transition-opacity shrink-0 min-w-0"
          aria-label={`${APP_NAME} — الصفحة الرئيسية`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/favicon-96x96.png"
            alt="شعار دليل الصنايعية"
            width={96}
            height={96}
            fetchPriority="high"
            decoding="async"
            className="size-9 sm:size-10 shrink-0 object-contain transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col text-start min-w-0">
            <span className="text-base sm:text-lg md:text-xl font-bold leading-tight tracking-normal text-foreground truncate max-w-[200px] sm:max-w-none">
              {APP_NAME}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
                <ShieldCheck className="size-2.5" aria-hidden="true" />
              </span>
              <span>فنيون معتمدون</span>
            </span>
          </div>
        </Link>

        {/* روابط الديسكتوب */}
        <NavLinks />

        {/* زر البحث السريع على الديسكتوب (Ctrl+K) */}
        <HeaderSearchButton />

        {/* الإجراءات: تبديل الثيم + القائمة والحساب + زر انضم كصنايعي */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />

          <TechnicianPortalLink
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-sm font-semibold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] select-none shadow-xs"
          >
            <UserPlus className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>انضم كصنايعي</span>
          </TechnicianPortalLink>

          <ClientMobileDrawer portalUrl={portalUrl} />
        </div>
      </div>
    </header>
  );
}
