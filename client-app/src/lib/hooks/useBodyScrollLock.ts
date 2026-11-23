"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedState: {
  htmlOverflow: string;
  bodyOverflow: string;
  bodyPaddingRight: string;
} | null = null;

/**
 * قفل سكرول الصفحة عند فتح النوافذ المنبثقة أو عارض الصور لمنع اهتزاز الشاشة
 */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;

    if (lockCount === 0) {
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;

      savedState = {
        htmlOverflow: document.documentElement.style.overflow,
        bodyOverflow: document.body.style.overflow,
        bodyPaddingRight: document.body.style.paddingRight,
      };

      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";

      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }

    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0 && savedState) {
        document.documentElement.style.overflow = savedState.htmlOverflow;
        document.body.style.overflow = savedState.bodyOverflow;
        document.body.style.paddingRight = savedState.bodyPaddingRight;
        savedState = null;
      }
    };
  }, [active]);
}
