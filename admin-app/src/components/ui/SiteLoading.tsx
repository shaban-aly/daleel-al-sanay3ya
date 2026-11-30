import * as React from "react";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface SiteLoadingProps {
  fullScreen?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function SiteLoading({
  fullScreen = false,
  title = APP_NAME,
  subtitle,
  className,
}: SiteLoadingProps) {
  const displaySubtitle = subtitle ?? APP_TAGLINE.replace(`${APP_NAME} — `, "");

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        fullScreen
          ? "fixed inset-0 z-50 flex min-h-dvh flex-col items-center justify-center bg-background/95 backdrop-blur-sm px-4 py-6 text-center select-none"
          : "flex flex-1 min-h-[calc(100dvh-10rem)] sm:min-h-[calc(100dvh-12rem)] flex-col items-center justify-center px-4 py-8 sm:py-12 text-center select-none",
        className
      )}
    >
      {/* الحاوية الخارجية للشعار وحلقة الدوران */}
      <div className="relative flex size-20 sm:size-24 items-center justify-center">
        {/* حلقة الدوران الخارجية */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] sm:border-4 border-accent/20 border-t-accent animate-spin motion-reduce:hidden"
        />
        {/* بطاقة الشعار الداخلية */}
        <div className="flex size-14 sm:size-16 items-center justify-center rounded-full bg-card border border-border/70 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/favicon-96x96.png"
            alt={title}
            width={96}
            height={96}
            className="size-9 sm:size-11 object-contain drop-shadow-2xs select-none"
          />
        </div>
      </div>

      {/* النصوص والخطوط المتجاوبة */}
      <div className="mt-5 sm:mt-6 text-center">
        <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-normal">
          {title}
        </h2>
        {displaySubtitle ? (
          <p className="text-xs sm:text-sm text-muted-foreground max-w-xs sm:max-w-md mx-auto leading-relaxed mt-1.5">
            {displaySubtitle}
          </p>
        ) : null}
      </div>

      {/* مؤشر نبض إضافي للتحميل */}
      <div className="mt-4 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-accent">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />
          <span className="size-1.5 rounded-full bg-accent animate-pulse motion-reduce:animate-none [animation-delay:200ms]" />
          <span className="size-1.5 rounded-full bg-accent animate-pulse motion-reduce:animate-none [animation-delay:400ms]" />
        </span>
        <span>جاري التحميل...</span>
      </div>

      {/* نص مخفي لقارئات الشاشة */}
      <span className="sr-only">جاري تحميل المحتوى، يرجى الانتظار...</span>
    </div>
  );
}
