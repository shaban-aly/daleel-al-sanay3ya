"use client";

import { useSyncExternalStore } from "react";
import { getStandaloneSnapshot, subscribeStandalone } from "./useStandaloneMode";

export type InAppBrowserPlatform = "android" | "ios" | "other";
export type InAppBrowserKind = "facebook" | "instagram" | "messenger" | "tiktok" | "other" | null;

export interface InAppBrowserDetection {
  isInAppBrowser: boolean;
  platform: InAppBrowserPlatform;
  appKind: InAppBrowserKind;
}

export interface InAppBrowserState extends InAppBrowserDetection {
  isStandalone: boolean;
}

const ATTRIBUTION_STORAGE_KEY = "daleel_client_attribution";
const ALLOWLISTED_ATTRIBUTION_KEYS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content",
  "utm_term", "fbclid", "ttclid", "gclid",
] as const;

const SERVER_SNAPSHOT: InAppBrowserState = {
  isInAppBrowser: false, platform: "other", appKind: null, isStandalone: false,
};

let cachedKey = "";
let cachedSnapshot: InAppBrowserState = SERVER_SNAPSHOT;
const getServerSnapshot = () => SERVER_SNAPSHOT;

function detectPlatform(ua: string): InAppBrowserPlatform {
  if (/Android/i.test(ua)) return "android";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  return "other";
}

export function detectInAppBrowserFromUa(ua: string): InAppBrowserDetection {
  const platform = detectPlatform(ua);
  if (!ua) return { isInAppBrowser: false, platform, appKind: null };

  let appKind: InAppBrowserKind = null;
  if (/MessengerForiOS|Orca-Android|Messenger/i.test(ua)) appKind = "messenger";
  else if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|FBLite/i.test(ua)) appKind = "facebook";
  else if (/Instagram/i.test(ua)) appKind = "instagram";
  else if (/BytedanceWebview|musical_ly|TikTok|ByteLocale|TTWebView|Trill/i.test(ua)) appKind = "tiktok";
  else if (/Snapchat|Twitter|LinkedInApp|Line\/|MicroMessenger/i.test(ua)) appKind = "other";
  else if (platform === "android" && /;\s*wv\)/i.test(ua) && !/SamsungBrowser|EdgA|Firefox/i.test(ua)) {
    appKind = "other";
  } else if (platform === "ios" && !/Safari\//i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua)) {
    appKind = "other";
  }

  return { isInAppBrowser: appKind !== null, platform, appKind };
}

function getClientSnapshot(): InAppBrowserState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const ua = window.navigator.userAgent;
  const isStandalone = getStandaloneSnapshot();
  const key = `${ua}|${isStandalone ? "1" : "0"}`;
  if (key === cachedKey) return cachedSnapshot;

  const detected = detectInAppBrowserFromUa(ua);
  cachedKey = key;
  cachedSnapshot = isStandalone
    ? { isInAppBrowser: false, platform: detected.platform, appKind: null, isStandalone: true }
    : { ...detected, isStandalone: false };
  return cachedSnapshot;
}

export function useInAppBrowser(): InAppBrowserState {
  return useSyncExternalStore(subscribeStandalone, getClientSnapshot, getServerSnapshot);
}

function readStoredAttribution(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Record<string, string> = {};
    for (const key of ALLOWLISTED_ATTRIBUTION_KEYS) {
      const value = parsed[key];
      if (typeof value === "string" && value.trim()) result[key] = value.trim();
    }
    return result;
  } catch {
    return {};
  }
}

export function captureAttributionParams(): void {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const merged = readStoredAttribution();
    let changed = false;
    for (const key of ALLOWLISTED_ATTRIBUTION_KEYS) {
      const value = params.get(key)?.trim();
      if (value && merged[key] !== value) {
        merged[key] = value;
        changed = true;
      }
    }
    if (changed && Object.keys(merged).length > 0) {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // تجاهل أخطاء التخزين في بيئات التصفح المقيدة
  }
}

export function appendAttributionParams(rawUrl: string): string {
  if (typeof window === "undefined" || !rawUrl) return rawUrl;
  const stored = readStoredAttribution();
  const keys = Object.keys(stored);
  if (keys.length === 0) return rawUrl;
  try {
    const isAbsolute = /^https?:\/\//i.test(rawUrl);
    const url = new URL(rawUrl, window.location.origin);
    for (const key of keys) {
      if (!url.searchParams.has(key) && stored[key]) url.searchParams.set(key, stored[key]);
    }
    return isAbsolute ? url.toString() : `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return rawUrl;
  }
}

export function buildEscapedTargetUrl(): string {
  if (typeof window === "undefined") return "";
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete("iab_escape_failed");
    for (const [key, value] of Object.entries(readStoredAttribution())) {
      if (!url.searchParams.has(key) && value) url.searchParams.set(key, value);
    }
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export function buildAndroidBrowserIntentUrl(targetUrl: string): string {
  try {
    const base = typeof window !== "undefined" ? window.location.origin : "https://localhost";
    const parsed = new URL(targetUrl, base);
    const scheme = parsed.protocol === "http:" ? "http" : "https";
    const stripped = parsed.toString().replace(/^https?:\/\//i, "");
    const fallback = new URL(parsed.toString());
    fallback.searchParams.set("iab_escape_failed", "1");
    return `intent://${stripped}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(fallback.toString())};end`;
  } catch {
    return targetUrl;
  }
}
