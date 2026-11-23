"use client";

/**
 * Avatar — مبني على @radix-ui/react-avatar
 * صورة دائرية مع fallback حرف بلون المهنة (--cat-N).
 * كل الألوان من CSS tokens. لا ألوان خام.
 */

import * as React from "react";
import * as RadixAvatar from "@radix-ui/react-avatar";
import { cn } from "@/lib/utils";

export const Avatar = React.forwardRef<
  React.ComponentRef<typeof RadixAvatar.Root>,
  React.ComponentPropsWithoutRef<typeof RadixAvatar.Root>
>(({ className, ...props }, ref) => (
  <RadixAvatar.Root
    ref={ref}
    className={cn(
      "relative flex shrink-0 overflow-hidden rounded-full",
      className
    )}
    {...props}
  />
));
Avatar.displayName = "Avatar";

export const AvatarImage = React.forwardRef<
  React.ComponentRef<typeof RadixAvatar.Image>,
  React.ComponentPropsWithoutRef<typeof RadixAvatar.Image>
>(({ className, ...props }, ref) => (
  <RadixAvatar.Image
    ref={ref}
    className={cn("aspect-square h-full w-full object-cover", className)}
    {...props}
  />
));
AvatarImage.displayName = "AvatarImage";

export interface AvatarFallbackProps
  extends React.ComponentPropsWithoutRef<typeof RadixAvatar.Fallback> {
  /** لون الخلفية — استخدم var(--cat-N) أو bg-elevated */
  colorVar?: string;
}

export const AvatarFallback = React.forwardRef<
  React.ComponentRef<typeof RadixAvatar.Fallback>,
  AvatarFallbackProps
>(({ className, colorVar, style, ...props }, ref) => (
  <RadixAvatar.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full",
      "text-sm font-bold text-on-accent select-none",
      // إذا لم يُعطَ colorVar نستخدم accent كـ fallback
      !colorVar && "bg-accent",
      className
    )}
    style={colorVar ? { backgroundColor: `var(${colorVar})`, ...style } : style}
    {...props}
  />
));
AvatarFallback.displayName = "AvatarFallback";
