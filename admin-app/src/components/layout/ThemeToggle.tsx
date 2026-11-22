"use client";

import * as React from "react";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className,
  showLabel = false,
}) => {
  const [theme, setTheme] = React.useState<"light" | "dark">("light");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  // لتجنب مشاكل عدم تطابق SSR أثناء الـ Hydration
  if (!mounted) {
    return (
      <button
        type="button"
        className={cn(
          "min-h-10 px-3 py-2 rounded-xl bg-elevated hover:bg-popover border border-border",
          "text-foreground transition-colors flex items-center justify-center gap-2 cursor-pointer",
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
        "min-h-10 px-3 py-2 rounded-xl bg-elevated hover:bg-popover border border-border",
        "text-foreground transition-colors flex items-center justify-center gap-2 cursor-pointer select-none",
        className
      )}
      aria-label={isDark ? "التحويل للوضع الفاتح" : "التحويل للوضع الداكن"}
      title={isDark ? "التحويل للوضع الفاتح" : "التحويل للوضع الداكن"}
    >
      {isDark ? (
        <Sun className="size-5 text-warning shrink-0" />
      ) : (
        <Moon className="size-5 text-accent shrink-0" />
      )}
      {showLabel && (
        <span className="text-sm font-semibold">
          {isDark ? "الوضع الفاتح" : "الوضع الداكن"}
        </span>
      )}
    </button>
  );
};
