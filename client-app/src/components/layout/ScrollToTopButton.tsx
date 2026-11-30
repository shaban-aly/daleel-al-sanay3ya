"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

export function ScrollToTopButton() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const isProfilePage = pathname.startsWith("/technicians/");

  useEffect(() => {
    function handleScroll() {
      setVisible(window.scrollY > 500);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="العودة لأعلى الصفحة"
      className={`fixed bottom-20 lg:bottom-6 start-4 sm:start-6 z-40 ${
        isProfilePage ? "hidden lg:flex" : "flex"
      } size-11 sm:size-12 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-[var(--card-shadow)] transition-all duration-200 hover:border-accent hover:text-accent active:scale-95 cursor-pointer ${
        visible ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-4"
      }`}
    >
      <ArrowUp className="size-5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}
