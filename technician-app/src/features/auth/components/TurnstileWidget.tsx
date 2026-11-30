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
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setToken("");
  }

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;

    void loadTurnstileApi().then((api) => {
      if (cancelled || !api || !containerRef.current) return;

      const widgetId = api.render(containerRef.current, {
        sitekey: siteKey,
        language: "ar",
        theme: "auto",
        callback: (nextToken: string) => {
          setToken(nextToken);
          onTokenChangeRef.current(nextToken);
        },
        "expired-callback": () => {
          setToken("");
          onTokenChangeRef.current("");
        },
        "error-callback": () => {
          setToken("");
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
      {error && (
        <p role="alert" className="text-xs font-semibold text-danger-text text-start">
          {error}
        </p>
      )}
    </div>
  );
}
