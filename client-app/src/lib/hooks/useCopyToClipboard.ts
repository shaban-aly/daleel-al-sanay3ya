"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * هوك نسخ النصوص للحافظة مع حالة تأكيد أو تعذر بصرية ومؤقت لإعادة الضبط
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string) => {
      if (!text) return false;
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch {
        ok = false;
      }

      if (!ok) {
        try {
          const textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.setAttribute("readonly", "");
          textarea.style.position = "fixed";
          textarea.style.top = "0";
          textarea.style.left = "0";
          textarea.style.opacity = "0";
          textarea.style.fontSize = "16px";
          document.body.appendChild(textarea);
          textarea.select();
          textarea.setSelectionRange(0, text.length);
          ok = document.execCommand("copy");
          document.body.removeChild(textarea);
        } catch {
          ok = false;
        }
      }

      if (timer.current) clearTimeout(timer.current);
      if (ok) {
        setFailed(false);
        setCopied(true);
      } else {
        setCopied(false);
        setFailed(true);
      }
      timer.current = setTimeout(() => {
        setCopied(false);
        setFailed(false);
      }, resetMs);

      return ok;
    },
    [resetMs]
  );

  return { copied, failed, copy };
}
