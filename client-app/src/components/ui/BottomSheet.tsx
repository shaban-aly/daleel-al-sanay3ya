"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function BottomSheet({ open, onClose, title, children, footer }: BottomSheetProps) {
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);
  useBodyScrollLock(open);

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleClose() {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 250);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closing]);

  if (!open || !mounted) return null;
  const visible = !closing;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-50 flex flex-col justify-end ${closing ? "pointer-events-none" : ""}`}
    >
      <button
        type="button"
        aria-label="إغلاق"
        onClick={handleClose}
        className={`fixed inset-0 bg-black/60 transition-opacity duration-250 cursor-pointer ${visible ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-3xl border-t border-border bg-card shadow-[var(--card-shadow)] transition-transform duration-250 ease-out ${
          visible ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="shrink-0 border-b border-border px-5 pb-3.5 pt-3">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-border" />
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold text-foreground">{title}</h2>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={handleClose}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground cursor-pointer"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{children}</div>

        {footer && <div className="shrink-0 border-t border-border p-4 bg-card">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
