"use client";

/**
 * Sheet (Drawer) — مبني على @radix-ui/react-dialog
 * درج جانبي ينزلق من أطراف الشاشة. مناسب لقوائم الموبايل وأدراج التفاصيل.
 * كل الألوان من CSS tokens. bg-black/60 للـ Overlay (مسموح في AGENTS.md).
 */

import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = RadixDialog.Root;
export const SheetTrigger = RadixDialog.Trigger;
export const SheetClose = RadixDialog.Close;
export const SheetPortal = RadixDialog.Portal;

// ─── Overlay ─────────────────────────────────────────────────────────────────
export const SheetOverlay = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Overlay>
>(({ className, ...props }, ref) => (
  <RadixDialog.Overlay
    ref={ref}
    className={cn(
      // bg-black/60 مسموح به في AGENTS.md للـ Backdrop
      "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
SheetOverlay.displayName = "SheetOverlay";

// ─── Content ─────────────────────────────────────────────────────────────────
export type SheetSide = "start" | "end" | "top" | "bottom";

const sideStyles: Record<SheetSide, string> = {
  // end = يمين في LTR، يسار في RTL (جانب الدرج الأساسي للقائمة)
  end: "inset-y-0 end-0 h-full w-72 border-s border-border",
  start: "inset-y-0 start-0 h-full w-72 border-e border-border",
  top: "inset-x-0 top-0 w-full border-b border-border",
  bottom: "inset-x-0 bottom-0 w-full border-t border-border",
};

const slideIn: Record<SheetSide, string> = {
  end: "data-[state=open]:slide-in-from-end data-[state=closed]:slide-out-to-end",
  start: "data-[state=open]:slide-in-from-start data-[state=closed]:slide-out-to-start",
  top: "data-[state=open]:slide-in-from-top data-[state=closed]:slide-out-to-top",
  bottom: "data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
};

export interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  side?: SheetSide;
  hideCloseButton?: boolean;
}

export const SheetContent = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Content>,
  SheetContentProps
>(({ className, children, side = "end", hideCloseButton = false, ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <RadixDialog.Content
      ref={ref}
      className={cn(
        "fixed z-50 bg-elevated flex flex-col p-4 overflow-y-auto overscroll-contain",
        "shadow-2xl focus-visible:outline-none",
        // انيميشن
        "data-[state=open]:animate-in data-[state=closed]:animate-out duration-300",
        sideStyles[side],
        slideIn[side],
        className
      )}
      {...props}
    >
      {!hideCloseButton && (
        <div className="flex items-center justify-between pb-4 border-b border-border mb-4 shrink-0">
          <RadixDialog.Title className="text-base font-bold text-foreground sr-only">
            القائمة
          </RadixDialog.Title>
          <RadixDialog.Close
            className={cn(
              "p-1.5 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg ms-auto",
              "text-muted-foreground hover:text-foreground hover:bg-popover",
              "transition-colors focus-visible:outline-none focus-visible:ring-2",
              "focus-visible:ring-accent focus-visible:ring-offset-2"
            )}
            aria-label="إغلاق"
          >
            <X className="size-5" strokeWidth={2} aria-hidden="true" />
          </RadixDialog.Close>
        </div>
      )}
      {children}
    </RadixDialog.Content>
  </SheetPortal>
));
SheetContent.displayName = "SheetContent";

// ─── Header ──────────────────────────────────────────────────────────────────
export const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-start shrink-0", className)} {...props} />
);
SheetHeader.displayName = "SheetHeader";

export const SheetTitle = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn("text-lg font-bold text-foreground", className)}
    {...props}
  />
));
SheetTitle.displayName = "SheetTitle";

export const SheetDescription = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground leading-relaxed", className)}
    {...props}
  />
));
SheetDescription.displayName = "SheetDescription";

export const SheetFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("mt-auto pt-4 border-t border-border flex flex-col gap-2 shrink-0", className)}
    {...props}
  />
);
SheetFooter.displayName = "SheetFooter";
