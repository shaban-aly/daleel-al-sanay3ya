"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { useHydrated } from "@/lib/hooks/useHydrated";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode | ((close: () => void) => React.ReactNode);
}

export function BottomSheet({ open, onClose, title, children, footer }: BottomSheetProps) {
  const [closing, setClosing] = useState(false);
  const mounted = useHydrated();
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const handleClose = useCallback(() => {
    setClosing(true);
  }, []);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setClosing(false);
      onCloseRef.current();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [closing]);

  useBodyScrollLock(open);
  useFocusTrap(sheetRef, open && mounted, { onClose: handleClose });

  if (!open || !mounted) return null;
  const visible = !closing;

  return createPortal(
    <div
      role="presentation"
      className={`fixed inset-0 z-50 flex flex-col justify-end ${closing ? "pointer-events-none" : ""}`}
    >
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`fixed inset-0 bg-black/60 transition-opacity duration-250 cursor-pointer ${visible ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-3xl border-t border-border-strong bg-popover shadow-[var(--card-shadow)] transition-transform duration-250 ease-out focus:outline-none ${
          visible ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="shrink-0 border-b border-border-strong px-5 pb-3.5 pt-3">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-border-strong" />
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold text-foreground">{title}</h2>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={handleClose}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{children}</div>

        {footer && (
          <div className="shrink-0 border-t border-border-strong p-4 bg-popover">
            {typeof footer === "function" ? footer(handleClose) : footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
