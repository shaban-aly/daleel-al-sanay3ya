"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useLocalStorageStore } from "@/lib/hooks/useLocalStorageStore";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "tech_pwa_install_dismissed_at";
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

let deferredPromptStore: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();
let pwaInitialized = false;

function notifyPromptListeners() {
  for (const listener of Array.from(promptListeners)) {
    listener();
  }
}

function subscribeDeferredPrompt(onStoreChange: () => void): () => void {
  promptListeners.add(onStoreChange);
  return () => {
    promptListeners.delete(onStoreChange);
  };
}

function getDeferredPromptSnapshot(): BeforeInstallPromptEvent | null {
  return deferredPromptStore;
}

function getServerNull(): BeforeInstallPromptEvent | null {
  return null;
}

function initPwaListenersOnce() {
  if (pwaInitialized || typeof window === "undefined") return;
  pwaInitialized = true;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) =>
        Promise.all(
          regs
            .filter((reg) => {
              const scriptUrl =
                reg.active?.scriptURL ||
                reg.waiting?.scriptURL ||
                reg.installing?.scriptURL ||
                "";
              try {
                return !new URL(scriptUrl).pathname.endsWith("/sw.js");
              } catch {
                return false;
              }
            })
            .map((reg) => reg.unregister())
        )
      )
      .catch(() => {})
      .finally(() => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // تجاهل أخطاء التسجيل في البيئات غير المدعومة
        });
      });
  }

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    deferredPromptStore = event as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener("appinstalled", () => {
    deferredPromptStore = null;
    notifyPromptListeners();
  });
}

const emptySubscribe = () => () => {};
const getServerFalse = () => false;

function subscribeStandalone(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(nav.standalone)
  );
}

function getIosSafariSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari && !getStandaloneSnapshot();
}

function parseTimestamp(raw: string): number | undefined {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function serializeTimestamp(value: number | null): string {
  return value === null ? "" : String(value);
}

export function usePwaInstall() {
  const [now, setNow] = useState<number | null>(null);

  const deferredPrompt = useSyncExternalStore(
    subscribeDeferredPrompt,
    getDeferredPromptSnapshot,
    getServerNull
  );

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getServerFalse
  );

  const isIosSafari = useSyncExternalStore(
    emptySubscribe,
    getIosSafariSnapshot,
    getServerFalse
  );

  const {
    value: dismissedAt,
    setValue: setDismissedAt,
    hydrated,
  } = useLocalStorageStore<number | null>({
    key: DISMISS_STORAGE_KEY,
    fallback: null,
    parse: parseTimestamp,
    serialize: serializeTimestamp,
  });

  useEffect(() => {
    initPwaListenersOnce();

    const timer = window.setTimeout(() => {
      setNow(Date.now());
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    const timestamp = Date.now();
    setNow(timestamp);
    setDismissedAt(timestamp);
  }, [setDismissedAt]);

  const promptInstall = useCallback(async () => {
    const currentPrompt = deferredPromptStore;
    if (!currentPrompt) return;
    await currentPrompt.prompt();
    const choice = await currentPrompt.userChoice;
    deferredPromptStore = null;
    notifyPromptListeners();
    if (choice.outcome === "dismissed") {
      dismiss();
    }
  }, [dismiss]);

  const isDismissed =
    !hydrated ||
    (dismissedAt !== null &&
      (now === null || now - dismissedAt < DISMISS_COOLDOWN_MS));

  return {
    canInstall: deferredPrompt !== null,
    isIosSafari,
    isStandalone,
    isDismissed,
    promptInstall,
    dismiss,
  };
}
