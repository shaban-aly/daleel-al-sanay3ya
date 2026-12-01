"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useHydrated } from "@/lib/hooks/useHydrated";

const THEME_CHANGE_EVENT = "theme-change";
const DARK_THEME_COLOR = "#10131f";
const LIGHT_THEME_COLOR = "#f5f7ff";

function getSavedIsDark(): boolean {
  try {
    return localStorage.getItem("theme") !== "light";
  } catch {
    return true;
  }
}

function applyTheme(isDark: boolean): void {
  const root = document.documentElement;
  if (root.classList.contains("dark") !== isDark) {
    root.classList.toggle("dark", isDark);
  }

  const colorScheme = isDark ? "dark" : "light";
  if (root.style.colorScheme !== colorScheme) {
    root.style.colorScheme = colorScheme;
  }

  const themeColor = isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length > 0) {
    metas.forEach((el) => {
      if (el.getAttribute("content") !== themeColor) {
        el.setAttribute("content", themeColor);
      }
    });
  } else {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = themeColor;
    document.head.appendChild(meta);
  }
}

function subscribeTheme(onStoreChange: () => void): () => void {
  const syncThemeFromStorage = () => {
    const shouldBeDark = getSavedIsDark();
    if (document.documentElement.classList.contains("dark") !== shouldBeDark) {
      applyTheme(shouldBeDark);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== "theme") return;
    applyTheme(getSavedIsDark());
    onStoreChange();
  };

  const observer = new MutationObserver(() => {
    syncThemeFromStorage();
    onStoreChange();
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  syncThemeFromStorage();

  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    observer.disconnect();
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return true;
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

    try {
      localStorage.setItem("theme", nextDark ? "dark" : "light");
    } catch {}

    applyTheme(nextDark);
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
