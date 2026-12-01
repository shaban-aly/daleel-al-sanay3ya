"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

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
const TURNSTILE_LOAD_TIMEOUT_MS = 8000;
let turnstileLoadPromise: Promise<TurnstileApi | null> | null = null;

function subscribeDomTheme(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const getDomThemeSnapshot = (): "dark" | "light" =>
  typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light";
const getDomThemeServerSnapshot = (): "dark" | "light" => "light";

function loadTurnstileApi(): Promise<TurnstileApi | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstileLoadPromise) return turnstileLoadPromise;

  turnstileLoadPromise = new Promise<TurnstileApi | null>((resolve) => {
    let settled = false;
    let timeoutId: number | null = null;
    let targetScript: HTMLScriptElement | null = null;

    const finish = (api: TurnstileApi | null) => {
      if (settled) return;
      settled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (targetScript) {
        targetScript.removeEventListener("load", onLoad);
        targetScript.removeEventListener("error", onError);
      }
      if (!api) turnstileLoadPromise = null;
      resolve(api);
    };

    const onLoad = () => {
      if (targetScript) targetScript.dataset.turnstileState = window.turnstile ? "loaded" : "error";
      finish(window.turnstile ?? null);
    };

    const onError = () => {
      if (targetScript) targetScript.dataset.turnstileState = "error";
      finish(null);
    };

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.turnstile) return finish(window.turnstile);
      if (existing.dataset.turnstileState === "error" || existing.dataset.turnstileState === "loaded") {
        existing.remove();
      } else {
        targetScript = existing;
        existing.addEventListener("load", onLoad, { once: true });
        existing.addEventListener("error", onError, { once: true });
        timeoutId = window.setTimeout(() => finish(null), TURNSTILE_LOAD_TIMEOUT_MS);
        return;
      }
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.turnstileState = "loading";
    targetScript = script;
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
    timeoutId = window.setTimeout(() => finish(null), TURNSTILE_LOAD_TIMEOUT_MS);
    document.head.appendChild(script);
  });

  return turnstileLoadPromise;
}

export function TurnstileWidget({ siteKey, onTokenChange, resetKey = 0, error }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const activeTheme = useSyncExternalStore(subscribeDomTheme, getDomThemeSnapshot, getDomThemeServerSnapshot);
  const prevThemeRef = useRef(activeTheme);
  const [token, setToken] = useState("");
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  const [prevTheme, setPrevTheme] = useState(activeTheme);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setToken("");
  }
  if (activeTheme !== prevTheme) {
    setPrevTheme(activeTheme);
    setToken("");
  }

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (prevThemeRef.current !== activeTheme) {
      prevThemeRef.current = activeTheme;
      onTokenChangeRef.current("");
    }
  }, [activeTheme]);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;

    void loadTurnstileApi().then((api) => {
      if (cancelled) return;
      if (!api || !containerRef.current) {
        setWidgetFailed(true);
        onTokenChangeRef.current("");
        return;
      }
      try {
        widgetIdRef.current = api.render(containerRef.current, {
          sitekey: siteKey,
          language: "ar",
          theme: activeTheme,
          callback: (nextToken: string) => {
            setWidgetFailed(false);
            setToken(nextToken);
            onTokenChangeRef.current(nextToken);
          },
          "expired-callback": () => {
            setToken("");
            onTokenChangeRef.current("");
          },
          "error-callback": () => {
            setToken("");
            setWidgetFailed(true);
            onTokenChangeRef.current("");
          },
        });
      } catch {
        setWidgetFailed(true);
        onTokenChangeRef.current("");
      }
    });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(widgetIdRef.current); } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, activeTheme, retryCount]);

  useEffect(() => {
    if (!resetKey || resetKey <= 0) return;
    onTokenChangeRef.current("");
    if (widgetIdRef.current && window.turnstile) window.turnstile.reset(widgetIdRef.current);
  }, [resetKey]);

  const handleRetry = () => {
    if (widgetIdRef.current && window.turnstile) {
      try { window.turnstile.remove(widgetIdRef.current); } catch {}
      widgetIdRef.current = null;
    }
    document.querySelectorAll<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`).forEach((s) => s.remove());
    turnstileLoadPromise = null;
    setToken("");
    setWidgetFailed(false);
    onTokenChangeRef.current("");
    setRetryCount((c) => c + 1);
  };

  if (!siteKey) return null;

  return (
    <div className="space-y-1.5">
      <input type="hidden" name="captchaToken" value={token} />
      {widgetFailed ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 bg-warning/10 border border-warning/40 rounded-xl p-3 text-xs text-foreground">
          <div className="flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-warning" strokeWidth={2} aria-hidden="true" />
            <span className="font-semibold leading-relaxed">تعذر تحميل التحقق الأمني. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:bg-popover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RotateCw className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>إعادة تحميل التحقق الأمني</span>
          </button>
        </div>
      ) : (
        <div ref={containerRef} className="min-h-16 flex items-center justify-center" />
      )}
      {error && <p role="alert" className="text-xs font-semibold text-danger text-start">{error}</p>}
    </div>
  );
}
