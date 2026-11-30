"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Menu, Wrench, X } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { MobileDrawerNav } from "./MobileDrawerNav";

export interface MobileDrawerProps {
  clientAppUrl: string;
}

const emptySubscribe = () => () => {};

/**
 * قائمة التنقل الجانبية للموبايل والشاشات المتوسطة لبوابة الصنايعية
 */
export function MobileDrawer({ clientAppUrl }: MobileDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const dismissWithoutFocus = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeDrawer]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="فتح قائمة التنقل"
        aria-expanded={isOpen}
        aria-controls="tech-mobile-drawer"
        className="inline-flex lg:hidden min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-strong bg-card text-foreground transition-colors hover:bg-popover hover:border-accent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <Menu className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div className="lg:hidden">
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs"
              onClick={closeDrawer}
              aria-hidden="true"
            />

            <div
              id="tech-mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="قائمة التنقل"
              className="fixed inset-y-0 start-0 z-50 flex w-[min(86vw,340px)] flex-col bg-card border-e border-border shadow-card"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border bg-elevated px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/favicon-96x96.png"
                    alt="شعار دليل الصنايعية"
                    width={36}
                    height={36}
                    className="size-9 shrink-0 object-contain"
                  />
                  <div className="flex flex-col text-start min-w-0">
                    <span className="text-sm font-bold text-foreground truncate">
                      {APP_NAME}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground truncate">
                      <Wrench
                        className="size-3 shrink-0 text-accent-text"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>بوابة الصنايعية</span>
                    </span>
                  </div>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="إغلاق قائمة التنقل"
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-popover hover:border-accent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <X className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <Suspense fallback={null}>
                <MobileDrawerNav
                  clientAppUrl={clientAppUrl}
                  onNavigate={dismissWithoutFocus}
                />
              </Suspense>

              <div className="border-t border-border bg-elevated px-4 py-3 text-center text-xs font-semibold text-muted-foreground">
                {APP_NAME} — محافظة السويس
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
