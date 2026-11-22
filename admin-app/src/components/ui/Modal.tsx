"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

const maxWidthStyles: Record<NonNullable<ModalProps["maxWidth"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  full: "max-w-4xl",
};

const emptySubscribe = () => () => {};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  maxWidth = "lg",
}) => {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // إغلاق المودال عند ضغط مفتاح Escape وقفل تمرير الصفحة
  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) {
    return null;
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs transition-opacity duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
        aria-describedby={description ? "modal-description" : undefined}
        className={cn(
          "bg-popover border border-border-strong rounded-[var(--radius-card)] shadow-[var(--card-shadow)]",
          "w-full p-6 relative flex flex-col max-h-[90vh] overflow-hidden text-foreground text-start",
          maxWidthStyles[maxWidth],
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* زر الإغلاق في الزاوية العلوية المقابلة (End في RTL) */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 end-4 p-2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-elevated transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          aria-label="إغلاق النافذة"
        >
          <X className="size-5 shrink-0" aria-hidden="true" />
        </button>

        {/* رأس النافذة المنبثقة */}
        {(title || description) && (
          <div className="mb-4 ps-1 pe-10 border-b border-border pb-3">
            {title && (
              <h2
                id="modal-title"
                className="text-lg md:text-xl font-bold leading-snug text-foreground"
              >
                {title}
              </h2>
            )}
            {description && (
              <p
                id="modal-description"
                className="mt-1 text-sm text-muted-foreground leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>
        )}

        {/* محتوى النافذة المنبثقة */}
        <div className="overflow-y-auto overscroll-contain flex-1 py-1 px-0.5">{children}</div>

        {/* أسفل النافذة المنبثقة (أزرار القرار) */}
        {footer && (
          <div className="mt-6 pt-4 border-t border-border flex items-center justify-end gap-3 flex-wrap">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
