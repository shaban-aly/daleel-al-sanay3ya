"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getStandaloneSnapshot, subscribeStandalone } from "./useStandaloneMode";

export type InAppBrowserAppKind =
  | "facebook"
  | "instagram"
  | "messenger"
  | "tiktok"
  | "other"
  | null;

export type InAppBrowserPlatform = "android" | "ios" | "other";

export interface InAppBrowserInfo {
  isInAppBrowser: boolean;
  platform: InAppBrowserPlatform;
  appKind: InAppBrowserAppKind;
  isStandalone: boolean;
}

const ATTRIBUTION_STORAGE_KEY = "daleel_tech_attribution";
const ATTRIBUTION_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "ttclid",
  "gclid",
] as const;

const emptySubscribe = () => () => {};
const getServerEmptyString = () => "";
const getServerFalse = () => false;

function getNavigatorUaSnapshot(): string {
  return typeof window === "undefined" ? "" : window.navigator.userAgent || "";
}

function detectPlatformFromUa(ua: string): InAppBrowserPlatform {
  if (/Android/i.test(ua)) return "android";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  return "other";
}

export function detectInAppBrowserFromUa(
  ua: string,
  isStandalone = false
): InAppBrowserInfo {
  const platform = detectPlatformFromUa(ua);
  if (!ua || isStandalone) {
    return { isInAppBrowser: false, platform, appKind: null, isStandalone };
  }

  let appKind: InAppBrowserAppKind = null;
  const isRealBrowser =
    /SamsungBrowser|EdgA|EdgiOS|FxiOS|CriOS|OPiOS|DuckDuckGo/i.test(ua);

  if (/MessengerForiOS|Orca-Android|Messenger/i.test(ua)) {
    appKind = "messenger";
  } else if (/Instagram/i.test(ua)) {
    appKind = "instagram";
  } else if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|FBLite/i.test(ua)) {
    appKind = "facebook";
  } else if (/BytedanceWebview|musical_ly|TikTok|ByteLocale|TTWebView|Trill/i.test(ua)) {
    appKind = "tiktok";
  } else if (/Snapchat|Twitter|LinkedInApp|Line\//i.test(ua)) {
    appKind = "other";
  } else if (
    !isRealBrowser &&
    !/Firefox/i.test(ua) &&
    platform === "android" &&
    /;\s*wv\)/i.test(ua)
  ) {
    appKind = "other";
  } else if (!isRealBrowser && platform === "ios" && !/Safari\//i.test(ua)) {
    appKind = "other";
  }

  return { isInAppBrowser: appKind !== null, platform, appKind, isStandalone: false };
}

export function captureAttributionParams(): void {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const incoming: Record<string, string> = {};
    for (const key of ATTRIBUTION_PARAM_KEYS) {
      const val = params.get(key)?.trim();
      if (val) incoming[key] = val;
    }
    if (Object.keys(incoming).length === 0) return;

    const rawExisting = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    const parsed = rawExisting ? (JSON.parse(rawExisting) as unknown) : null;
    const existing =
      parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
    window.sessionStorage.setItem(
      ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({ ...existing, ...incoming })
    );
  } catch {
    // تجاهل أخطاء sessionStorage في المتصفحات المقيدة
  }
}

export function buildEscapedTargetUrl(): string {
  if (typeof window === "undefined") return "";
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete("iab_escape_failed");
    try {
      const rawSaved = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
      const saved = rawSaved ? (JSON.parse(rawSaved) as Record<string, unknown>) : null;
      if (saved && typeof saved === "object") {
        for (const key of ATTRIBUTION_PARAM_KEYS) {
          const val = saved[key];
          if (!url.searchParams.has(key) && typeof val === "string" && val.trim()) {
            url.searchParams.set(key, val.trim());
          }
        }
      }
    } catch {
      // تجاهل أخطاء القراءة من sessionStorage
    }
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export function buildAndroidBrowserIntentUrl(targetUrl: string): string {
  try {
    const parsed = new URL(targetUrl);
    const scheme = parsed.protocol === "http:" ? "http" : "https";
    const normalizedUrl = parsed.toString();
    const withoutScheme = normalizedUrl.replace(/^https?:\/\//i, "");
    const fallbackObj = new URL(normalizedUrl);
    fallbackObj.searchParams.set("iab_escape_failed", "1");
    return `intent://${withoutScheme}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(fallbackObj.toString())};end`;
  } catch {
    return targetUrl;
  }
}

export function useInAppBrowser(): InAppBrowserInfo {
  const ua = useSyncExternalStore(
    emptySubscribe,
    getNavigatorUaSnapshot,
    getServerEmptyString
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getServerFalse
  );
  return useMemo(() => detectInAppBrowserFromUa(ua, isStandalone), [ua, isStandalone]);
}
