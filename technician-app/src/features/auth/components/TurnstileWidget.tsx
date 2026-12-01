"use client";

import { useEffect, useRef, useState } from "react";

interface TurnstileRenderOptions {
  sitekey: string;
  language?: string;
  theme?: "auto" | "light" | "dark";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileWidgetProps {
  siteKey: string;
  onTokenChange: (token: string) => void;
  resetKey?: number;
  error?: string;
}

const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_WIDGET_ERROR =
  "تعذر تحميل التحقق الأمني داخل هذا المتصفح. جرّب فتح الصفحة في Chrome أو Safari، أو المتابعة بحساب جوجل.";
let turnstileLoadPromise: Promise<TurnstileApi | null> | null = null;

function loadTurnstileApi(): Promise<TurnstileApi | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstileLoadPromise) return turnstileLoadPromise;

  turnstileLoadPromise = new Promise<TurnstileApi | null>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    const onReady = () => resolve(window.turnstile ?? null);

    if (existing) {
      if (window.turnstile) resolve(window.turnstile);
      else {
        existing.addEventListener("load", onReady, { once: true });
        existing.addEventListener("error", () => resolve(null), { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", onReady, { once: true });
    script.addEventListener("error", () => {
      turnstileLoadPromise = null;
      resolve(null);
    }, { once: true });
    document.head.appendChild(script);
  });

  return turnstileLoadPromise;
}

export function TurnstileWidget({
  siteKey,
  onTokenChange,
  resetKey = 0,
  error,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [token, setToken] = useState("");
  const [widgetError, setWidgetError] = useState<string | null>(null);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setToken("");
    setWidgetError(null);
  }

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;

    void loadTurnstileApi().then((api) => {
      if (cancelled) return;
      if (!api) {
        setWidgetError(TURNSTILE_WIDGET_ERROR);
        return;
      }
      if (!containerRef.current) return;

      setWidgetError(null);
      const widgetId = api.render(containerRef.current, {
        sitekey: siteKey,
        language: "ar",
        theme: "auto",
        callback: (nextToken: string) => {
          setToken(nextToken);
          setWidgetError(null);
          onTokenChangeRef.current(nextToken);
        },
        "expired-callback": () => {
          setToken("");
          onTokenChangeRef.current("");
        },
        "error-callback": () => {
          setToken("");
          setWidgetError(TURNSTILE_WIDGET_ERROR);
          onTokenChangeRef.current("");
        },
      });
      widgetIdRef.current = widgetId;
    });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  useEffect(() => {
    if (!resetKey || resetKey <= 0) return;
    onTokenChangeRef.current("");
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey]);

  if (!siteKey) return null;

  return (
    <div className="space-y-1.5">
      <input type="hidden" name="captchaToken" value={token} />
      <div ref={containerRef} className="min-h-16 flex items-center justify-center" />
      {(error || widgetError) && (
        <p role="alert" className="text-xs font-semibold text-danger-text text-start">
          {error || (
            <>
              تعذر تحميل التحقق الأمني داخل هذا المتصفح. جرّب فتح الصفحة في{" "}
              <span dir="ltr" translate="no">
                Chrome
              </span>{" "}
              أو{" "}
              <span dir="ltr" translate="no">
                Safari
              </span>
              ، أو المتابعة بحساب جوجل.
            </>
          )}
        </p>
      )}
    </div>
  );
}
