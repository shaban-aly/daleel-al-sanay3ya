"use client";

import * as React from "react";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

const emptySubscribe = () => () => {};

function subscribeToTheme(callback: () => void) {
  if (typeof document === "undefined") return () => {};

  const syncFromStorage = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("theme");
    } catch {
      saved = null;
    }
    const shouldBeDark = saved !== "light";
    const nextTheme: "light" | "dark" = shouldBeDark ? "dark" : "light";

    if (document.documentElement.classList.contains("dark") !== shouldBeDark) {
      document.documentElement.classList.toggle("dark", shouldBeDark);
      document.documentElement.style.colorScheme = nextTheme;
      syncThemeColorMeta(nextTheme);
    } else if (document.documentElement.style.colorScheme !== nextTheme) {
      document.documentElement.style.colorScheme = nextTheme;
      syncThemeColorMeta(nextTheme);
    }

    callback();
  };

  const observer = new MutationObserver(syncFromStorage);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === "theme") {
      syncFromStorage();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("theme-change", syncFromStorage);

  return () => {
    observer.disconnect();
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("theme-change", syncFromStorage);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

const THEME_COLOR_LIGHT = "#f5f7ff";
const THEME_COLOR_DARK = "#10131f";

function syncThemeColorMeta(theme: "light" | "dark") {
  if (typeof document === "undefined") return;
  const color = theme === "dark" ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length > 0) {
    metas.forEach((meta) => meta.setAttribute("content", color));
  } else {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
  }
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

  React.useEffect(() => {
    if (!mounted) return;
    syncThemeColorMeta(theme);
  }, [mounted, theme]);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const isNextDark = nextTheme === "dark";

    try {
      localStorage.setItem("theme", nextTheme);
    } catch {
      // Ignore storage access errors (e.g., restricted/private mode)
    }

    document.documentElement.classList.toggle("dark", isNextDark);
    document.documentElement.style.colorScheme = nextTheme;
    syncThemeColorMeta(nextTheme);
    window.dispatchEvent(new Event("theme-change"));
  };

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
        <span className="size-5 shrink-0" aria-hidden="true" />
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
        <Sun
          className="size-5 text-warning shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        <Moon
          className="size-5 text-accent shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
      {showLabel && (
        <span className="text-sm font-semibold">
          {isDark ? "الوضع الفاتح" : "الوضع الداكن"}
        </span>
      )}
    </button>
  );
};
