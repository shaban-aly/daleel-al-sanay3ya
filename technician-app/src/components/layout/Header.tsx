import Link from "next/link";
import { ArrowUpRight, Wrench } from "lucide-react";
import { APP_NAME, getClientAppUrl } from "@/lib/constants";
import { HeaderAuthActions } from "@/features/auth";
import { HeaderLandingNav } from "./HeaderLandingNav";
import { MobileDrawer } from "./MobileDrawer";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const clientAppUrl = getClientAppUrl();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-elevated/95 backdrop-blur-md transition-colors duration-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl text-foreground hover:opacity-95 transition-opacity min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          aria-label={`${APP_NAME} — بوابة الصنايعية`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/favicon-96x96.png"
            alt="شعار دليل الصنايعية"
            width={96}
            height={96}
            decoding="async"
            fetchPriority="high"
            className="size-9 sm:size-10 shrink-0 object-contain transition-transform group-hover:scale-105 motion-reduce:transform-none"
          />
          <div className="flex flex-col text-start min-w-0">
            <span className="text-base sm:text-lg font-bold leading-tight text-foreground truncate">
              {APP_NAME}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <Wrench className="size-3 text-accent shrink-0" aria-hidden="true" />
              <span>بوابة الصنايعية</span>
            </span>
          </div>
        </Link>

        <HeaderLandingNav />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href={clientAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border-strong bg-card px-3 py-2 text-sm font-semibold text-foreground whitespace-nowrap transition-colors hover:bg-popover hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span>الدليل العام</span>
            <ArrowUpRight className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
          </a>

          <ThemeToggle />

          <div className="hidden lg:flex items-center">
            <HeaderAuthActions />
          </div>

          <MobileDrawer clientAppUrl={clientAppUrl} />
        </div>
      </div>
    </header>
  );
}
