"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowUpRight,
  FileText,
  Headphones,
  Info,
  Menu,
  ShieldCheck,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { useClientSession } from "@/features/client-auth";
import { DrawerProfileCard } from "./DrawerProfileCard";
import { DrawerPwaInstallCard } from "./DrawerPwaInstallCard";
import { TechnicianPortalLink } from "./TechnicianPortalLink";

interface ClientMobileDrawerProps {
  portalUrl: string;
}

const QUICK_LINKS = [
  { href: "/request-technician", label: "اطلب فني عبر المنصة", icon: Wrench },
  { href: "/about", label: "عن دليل الصنايعية", icon: Info },
  { href: "/privacy", label: "سياسة الخصوصية", icon: ShieldCheck },
  { href: "/terms", label: "الشروط والأحكام", icon: FileText },
  { href: "/#contact-us", label: "تواصل مع الإدارة", icon: Headphones },
] as const;

export function ClientMobileDrawer({ portalUrl }: ClientMobileDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const mounted = useHydrated();
  const { user, profileCompleted, isDeleted } = useClientSession();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const hasIncompleteProfile = Boolean(user && !isDeleted && !profileCompleted);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeDrawer]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="فتح القائمة والحساب"
        aria-expanded={isOpen}
        aria-controls="client-nav-drawer"
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-strong bg-card text-foreground transition-colors hover:bg-popover hover:border-accent cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Menu className="size-5" strokeWidth={2} aria-hidden="true" />
        {hasIncompleteProfile && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -end-1 size-2.5 rounded-full bg-warning ring-2 ring-elevated"
          />
        )}
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <div
              aria-hidden="true"
              onClick={closeDrawer}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />

            <aside
              id="client-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="client-drawer-title"
              className="fixed inset-y-0 start-0 z-50 flex w-[min(86vw,340px)] flex-col bg-card border-e border-border shadow-card"
            >
              <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-elevated px-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/favicon-96x96.png"
                    alt="شعار دليل الصنايعية"
                    width={96}
                    height={96}
                    className="size-8 shrink-0 object-contain"
                  />
                  <span
                    id="client-drawer-title"
                    className="text-sm font-bold text-foreground truncate"
                  >
                    دليل الصنايعية — السويس
                  </span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="إغلاق القائمة"
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-card text-foreground transition-colors hover:bg-popover hover:border-accent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="size-5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-5 p-4">
                <DrawerProfileCard onNavigate={closeDrawer} />

                <nav
                  aria-label="روابط سريعة ومهمة"
                  className="space-y-2 text-start"
                >
                  <h2 className="px-1 text-xs font-bold text-muted-foreground">
                    روابط سريعة ومهمة
                  </h2>

                  <ul className="space-y-1.5">
                    <li>
                      <TechnicianPortalLink
                        href={portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={closeDrawer}
                        className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/10 px-3 py-2.5 text-sm font-semibold text-accent-text transition-colors hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <UserPlus
                            className="size-4 shrink-0"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            انضم كصنايعي (بوابة الصنايعية)
                          </span>
                        </span>
                        <ArrowUpRight
                          className="size-4 shrink-0"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </TechnicianPortalLink>
                    </li>

                    {QUICK_LINKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={closeDrawer}
                            className="flex min-h-11 items-center gap-2.5 rounded-xl border border-transparent px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-border hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <Icon
                              className="size-4 shrink-0 text-accent"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <DrawerPwaInstallCard onInstalled={closeDrawer} />
              </div>

              <div className="shrink-0 border-t border-border bg-elevated px-4 py-3 text-center text-xs font-semibold text-muted-foreground">
                دليل الصنايعية — محافظة السويس
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}
