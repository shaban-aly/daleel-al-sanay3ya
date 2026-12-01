"use client";

import * as React from "react";

export function syncThemeFromStorage() {
  try {
    const isDark = localStorage.getItem("theme") !== "light";
    const root = document.documentElement;
    if (root.classList.contains("dark") !== isDark) {
      root.classList.toggle("dark", isDark);
    }
    const scheme = isDark ? "dark" : "light";
    if (root.style.colorScheme !== scheme) {
      root.style.colorScheme = scheme;
    }
  } catch {
    // تجاهل أخطاء الوصول إلى التخزين المحلي
  }
}

export function ThemeSync() {
  React.useEffect(() => {
    syncThemeFromStorage();

    const observer = new MutationObserver(syncThemeFromStorage);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("storage", syncThemeFromStorage);
    window.addEventListener("theme-change", syncThemeFromStorage);

    return () => {
      observer.disconnect();
      window.removeEventListener("storage", syncThemeFromStorage);
      window.removeEventListener("theme-change", syncThemeFromStorage);
    };
  }, []);

  return null;
}
