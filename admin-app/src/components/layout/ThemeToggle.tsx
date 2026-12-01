"use client";

import * as React from "react";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { syncThemeFromStorage } from "./ThemeSync";

export interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

const emptySubscribe = () => () => {};

function subscribeToTheme(callback: () => void) {
  if (typeof document === "undefined") return () => {};

  const handleChange = () => {
    syncThemeFromStorage();
    callback();
  };

  const observer = new MutationObserver(handleChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  window.addEventListener("storage", handleChange);
  window.addEventListener("theme-change", handleChange);

  return () => {
    observer.disconnect();
    window.removeEventListener("storage", handleChange);
    window.removeEventListener("theme-change", handleChange);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): "light" | "dark" {
  return "dark";
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className,
  showLabel = false,
}) => {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const theme = React.useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerSnapshot
  );

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const isDark = nextTheme === "dark";

    try {
      localStorage.setItem("theme", nextTheme);
    } catch {
      // تجاهل أخطاء الوصول إلى التخزين المحلي
    }

    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = nextTheme;
    window.dispatchEvent(new Event("theme-change"));
  };

  // لتجنب مشاكل عدم تطابق SSR أثناء الـ Hydration
  if (!mounted) {
    return (
      <button
        type="button"
        className={cn(
          "min-h-11 min-w-11 px-3 py-2.5 rounded-xl bg-elevated hover:bg-popover border border-border",
          "text-foreground transition-colors flex items-center justify-center gap-2 cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
          className
        )}
        aria-label="تبديل مظهر العرض"
      >
        <span className="size-5 shrink-0" />
        {showLabel && <span className="text-sm font-semibold">المظهر</span>}
      </button>
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        "min-h-11 min-w-11 px-3 py-2.5 rounded-xl bg-elevated hover:bg-popover border border-border",
        "text-foreground transition-colors flex items-center justify-center gap-2 cursor-pointer select-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        className
      )}
      aria-label={isDark ? "التحويل للوضع الفاتح" : "التحويل للوضع الداكن"}
      title={isDark ? "التحويل للوضع الفاتح" : "التحويل للوضع الداكن"}
    >
      {isDark ? (
        <Sun className="size-5 text-warning shrink-0" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Moon className="size-5 text-accent shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      {showLabel && (
        <span className="text-sm font-semibold">
          {isDark ? "الوضع الفاتح" : "الوضع الداكن"}
        </span>
      )}
    </button>
  );
};
