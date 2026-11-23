"use client";

/**
 * Tabs — مبني على @radix-ui/react-tabs
 * شرائط التبويب المستخدمة في فلترة الصنايعية (قيد المراجعة / نشط / مرفوض / الكل).
 * تدعم dir="rtl" كقيمة افتراضية لتبدأ التبويبات من اليمين إلى اليسار وتتبع اتجاه اللغة العربية.
 * كل الألوان من CSS tokens. لا ألوان خام. لا dark: يدوي.
 */

import * as React from "react";
import * as RadixTabs from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export interface TabsProps
  extends React.ComponentPropsWithoutRef<typeof RadixTabs.Root> {}

export const Tabs = React.forwardRef<
  React.ComponentRef<typeof RadixTabs.Root>,
  TabsProps
>(({ dir = "rtl", className, ...props }, ref) => (
  <RadixTabs.Root
    ref={ref}
    dir={dir}
    className={cn("w-auto", className)}
    {...props}
  />
));
Tabs.displayName = "Tabs";

// ─── List ────────────────────────────────────────────────────────────────────
export const TabsList = React.forwardRef<
  React.ComponentRef<typeof RadixTabs.List>,
  React.ComponentPropsWithoutRef<typeof RadixTabs.List>
>(({ className, ...props }, ref) => (
  <RadixTabs.List
    ref={ref}
    className={cn(
      "inline-flex items-center gap-1 rounded-xl bg-elevated p-1 border border-border",
      className
    )}
    {...props}
  />
));
TabsList.displayName = "TabsList";

// ─── Trigger ─────────────────────────────────────────────────────────────────
export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof RadixTabs.Trigger>,
  React.ComponentPropsWithoutRef<typeof RadixTabs.Trigger>
>(({ className, ...props }, ref) => (
  <RadixTabs.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg",
      "px-3.5 py-2 text-sm font-semibold transition-colors duration-150",
      "cursor-pointer select-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
      "disabled:pointer-events-none disabled:opacity-50",
      // الحالة غير المفعّلة
      "text-muted-foreground hover:text-foreground hover:bg-popover",
      // الحالة المفعّلة: خلفية accent ونص on-accent
      "data-[state=active]:bg-accent data-[state=active]:text-on-accent data-[state=active]:shadow-xs",
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = "TabsTrigger";

// ─── Content ─────────────────────────────────────────────────────────────────
export const TabsContent = React.forwardRef<
  React.ComponentRef<typeof RadixTabs.Content>,
  React.ComponentPropsWithoutRef<typeof RadixTabs.Content>
>(({ className, ...props }, ref) => (
  <RadixTabs.Content
    ref={ref}
    className={cn(
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
));
TabsContent.displayName = "TabsContent";
