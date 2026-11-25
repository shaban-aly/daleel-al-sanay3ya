"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useHydrated } from "@/lib/hooks/useHydrated";

const THEME_CHANGE_EVENT = "theme-change";

function subscribeTheme(onStoreChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return false;
}

export function ThemeToggle() {
  const mounted = useHydrated();
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const toggleTheme = () => {
    const nextDark = !isDark;

    if (nextDark) {
      document.documentElement.classList.add("dark");
      try {
        localStorage.setItem("theme", "dark");
      } catch {}
    } else {
      document.documentElement.classList.remove("dark");
      try {
        localStorage.setItem("theme", "light");
      } catch {}
    }

    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (!mounted) {
    return (
      <div className="size-11 rounded-xl bg-elevated border border-border" />
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الليلي"}
      className="inline-flex size-11 items-center justify-center rounded-xl bg-elevated border border-border text-foreground hover:bg-popover transition-colors duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {isDark ? (
        <Sun className="size-5 text-warning" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Moon className="size-5 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  );
}
