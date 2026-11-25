"use client";

/**
 * Dialog — مبني على @radix-ui/react-dialog
 * يستبدل Modal.tsx الموجود تدريجياً. يرسم المحتوى في Portal ← لا مشاكل overflow.
 * كل الألوان من CSS tokens. لا ألوان خام. لا dark: يدوي.
 * الاستثناء الوحيد: bg-black/75 للـ Overlay (مسموح به في AGENTS.md).
 */

import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Root & simple re-exports ────────────────────────────────────────────────
export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;
export const DialogPortal = RadixDialog.Portal;

// ─── Overlay ─────────────────────────────────────────────────────────────────
export const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Overlay>
>(({ className, ...props }, ref) => (
  <RadixDialog.Overlay
    ref={ref}
    className={cn(
      // bg-black/75 مسموح به في AGENTS.md للـ Backdrop
      "fixed inset-0 z-50 bg-black/75 backdrop-blur-xs",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = "DialogOverlay";

// ─── Content ─────────────────────────────────────────────────────────────────
export type DialogMaxWidth = "sm" | "md" | "lg" | "xl" | "2xl" | "wide";

const maxWidthMap: Record<DialogMaxWidth, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  // wide = 896px — ليس full-viewport
  wide: "max-w-4xl",
};

export interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  maxWidth?: DialogMaxWidth;
  /**
   * هل يُغلق الـ Dialog عند الضغط خارجه؟ (افتراضي: true)
   * اضبطه false للنماذج التدميرية أو متعددة الخطوات.
   */
  closeOnOutsideClick?: boolean;
  hideCloseButton?: boolean;
}

export const DialogContent = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Content>,
  DialogContentProps
>(
  (
    {
      className,
      children,
      maxWidth = "lg",
      closeOnOutsideClick = true,
      hideCloseButton = false,
      onPointerDownOutside,
      onInteractOutside,
      ...props
    },
    ref
  ) => (
    <DialogPortal>
      <DialogOverlay />
      <RadixDialog.Content
        ref={ref}
        onPointerDownOutside={
          closeOnOutsideClick
            ? onPointerDownOutside
            : (e) => e.preventDefault()
        }
        onInteractOutside={
          closeOnOutsideClick
            ? onInteractOutside
            : (e) => e.preventDefault()
        }
        className={cn(
          // موضع مركزي ثابت
          "fixed start-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
          // RTL: نعكس الـ translate للمحور الأفقي
          "[[dir=rtl]_&]:translate-x-1/2",
          // سطح popover من tokens
          "bg-popover border border-border-strong rounded-[var(--radius-card)] shadow-[var(--card-shadow)]",
          "w-[calc(100%-2rem)] p-4 md:p-6 flex flex-col max-h-[90vh]",
          "text-foreground text-start overflow-hidden",
          maxWidthMap[maxWidth],
          // انيميشن
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[state=closed]:slide-out-to-top-[2%] data-[state=open]:slide-in-from-top-[2%]",
          "focus-visible:outline-none",
          className
        )}
        {...props}
      >
        {children}

        {!hideCloseButton && (
          <RadixDialog.Close
            className={cn(
              "absolute top-4 end-4 p-2 min-h-12 min-w-12",
              "inline-flex items-center justify-center rounded-lg",
              "text-muted-foreground hover:text-foreground hover:bg-elevated",
              "transition-colors focus-visible:outline-none focus-visible:ring-2",
              "focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
            )}
            aria-label="إغلاق النافذة"
          >
            <X className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          </RadixDialog.Close>
        )}
      </RadixDialog.Content>
    </DialogPortal>
  )
);
DialogContent.displayName = "DialogContent";

// ─── Header ──────────────────────────────────────────────────────────────────
export const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("mb-4 ps-1 pe-14 border-b border-border pb-3 shrink-0", className)}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

// ─── Title ───────────────────────────────────────────────────────────────────
export const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn("text-lg md:text-xl font-bold leading-snug text-foreground", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

// ─── Description ─────────────────────────────────────────────────────────────
export const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description
    ref={ref}
    className={cn("mt-1 text-sm text-muted-foreground leading-relaxed", className)}
    {...props}
  />
));
DialogDescription.displayName = "DialogDescription";

// ─── Body (scrollable) ───────────────────────────────────────────────────────
export const DialogBody = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "overflow-y-auto overflow-x-hidden min-w-0 overscroll-contain flex-1 py-1 px-0.5",
      className
    )}
    {...props}
  />
);
DialogBody.displayName = "DialogBody";

// ─── Footer ──────────────────────────────────────────────────────────────────
export const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "mt-6 pt-4 border-t border-border flex items-center justify-end gap-3 flex-wrap shrink-0",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";
