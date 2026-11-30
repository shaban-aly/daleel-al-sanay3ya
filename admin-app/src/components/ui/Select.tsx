"use client";

/**
 * Select — مبني على @radix-ui/react-select
 * يرسم قائمة الخيارات في portal داخل document.body ← يحل مشكلة اقتصاصها داخل المودال.
 * كل الألوان من CSS tokens فقط. لا ألوان Tailwind خام. لا dark: يدوي.
 */

import * as React from "react";
import * as RadixSelect from "@radix-ui/react-select";
import { AlertCircle, Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Root re-exports ────────────────────────────────────────────────────────
export const Select = RadixSelect.Root;
export const SelectGroup = RadixSelect.Group;
export const SelectValue = RadixSelect.Value;

// ─── Trigger ────────────────────────────────────────────────────────────────
export interface SelectTriggerProps
  extends React.ComponentPropsWithoutRef<typeof RadixSelect.Trigger> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof RadixSelect.Trigger>,
  SelectTriggerProps
>(({ className, label, error, helperText, children, id, ...props }, ref) => {
  const generatedId = React.useId();
  const triggerId = id || generatedId;

  return (
    <div className="w-full space-y-1.5 text-start">
      {label && (
        <label
          htmlFor={triggerId}
          className="block text-sm font-semibold text-foreground select-none"
        >
          {label}
        </label>
      )}

      <RadixSelect.Trigger
        ref={ref}
        id={triggerId}
        aria-invalid={Boolean(error)}
        className={cn(
          "min-h-12 w-full rounded-xl bg-elevated px-3.5 text-base text-foreground",
          "inline-flex items-center justify-between gap-2",
          "border transition-colors duration-150 cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "data-[placeholder]:text-muted-foreground",
          error
            ? "border-danger focus-visible:ring-danger"
            : "border-border-strong focus-visible:ring-accent focus-visible:border-accent",
          className
        )}
        {...props}
      >
        {children}
        <RadixSelect.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 border border-danger/30 px-2.5 py-1.5 text-xs font-semibold text-foreground flex items-center gap-1.5 leading-relaxed"
        >
          <AlertCircle className="size-3.5 text-danger shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {!error && helperText && (
        <p className="text-xs text-muted-foreground leading-relaxed">{helperText}</p>
      )}
    </div>
  );
});
SelectTrigger.displayName = "SelectTrigger";

// ─── Content (Portal) ────────────────────────────────────────────────────────
export const SelectContent = React.forwardRef<
  React.ComponentRef<typeof RadixSelect.Content>,
  React.ComponentPropsWithoutRef<typeof RadixSelect.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <RadixSelect.Portal>
    <RadixSelect.Content
      ref={ref}
      position={position}
      sideOffset={6}
      className={cn(
        // سطح popover من tokens
        "bg-popover border border-border-strong rounded-xl shadow-[var(--card-shadow)]",
        "text-foreground text-base overflow-hidden",
        "z-50 min-w-[var(--radix-select-trigger-width)]",
        // انيميشن ظهور
        "data-[state=open]:animate-in data-[state=closed]:animate-out",
        "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
        className
      )}
      {...props}
    >
      {/* سكرول للأعلى */}
      <RadixSelect.ScrollUpButton className="flex items-center justify-center py-1 text-muted-foreground">
        <ChevronUp className="size-4" strokeWidth={2} aria-hidden="true" />
      </RadixSelect.ScrollUpButton>

      <RadixSelect.Viewport className="p-1.5 max-h-60">
        {children}
      </RadixSelect.Viewport>

      {/* سكرول للأسفل */}
      <RadixSelect.ScrollDownButton className="flex items-center justify-center py-1 text-muted-foreground">
        <ChevronDown className="size-4" strokeWidth={2} aria-hidden="true" />
      </RadixSelect.ScrollDownButton>
    </RadixSelect.Content>
  </RadixSelect.Portal>
));
SelectContent.displayName = "SelectContent";

// ─── Label ───────────────────────────────────────────────────────────────────
export const SelectLabel = React.forwardRef<
  React.ComponentRef<typeof RadixSelect.Label>,
  React.ComponentPropsWithoutRef<typeof RadixSelect.Label>
>(({ className, ...props }, ref) => (
  <RadixSelect.Label
    ref={ref}
    className={cn("px-3 py-1.5 text-xs font-semibold text-muted-foreground select-none", className)}
    {...props}
  />
));
SelectLabel.displayName = "SelectLabel";

// ─── Item ────────────────────────────────────────────────────────────────────
export const SelectItem = React.forwardRef<
  React.ComponentRef<typeof RadixSelect.Item>,
  React.ComponentPropsWithoutRef<typeof RadixSelect.Item>
>(({ className, children, ...props }, ref) => (
  <RadixSelect.Item
    ref={ref}
    className={cn(
      "relative flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium",
      "cursor-pointer select-none outline-none",
      "text-foreground",
      // الحالة المحددة: خلفية accent مع نص on-accent
      "data-[state=checked]:bg-accent data-[state=checked]:text-on-accent",
      // هوفر وفوكس بدون checked
      "data-[highlighted]:bg-elevated data-[highlighted]:text-foreground",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    {/* أيقونة التأكيد في الـ End (RTL) */}
    <span className="absolute end-3 flex size-4 items-center justify-center">
      <RadixSelect.ItemIndicator>
        <Check className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      </RadixSelect.ItemIndicator>
    </span>

    <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
  </RadixSelect.Item>
));
SelectItem.displayName = "SelectItem";

// ─── Separator ───────────────────────────────────────────────────────────────
export const SelectSeparator = React.forwardRef<
  React.ComponentRef<typeof RadixSelect.Separator>,
  React.ComponentPropsWithoutRef<typeof RadixSelect.Separator>
>(({ className, ...props }, ref) => (
  <RadixSelect.Separator
    ref={ref}
    className={cn("my-1 h-px bg-border", className)}
    {...props}
  />
));
SelectSeparator.displayName = "SelectSeparator";
