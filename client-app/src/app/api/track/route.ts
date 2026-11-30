import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getSiteUrl } from "@/lib/constants";
import { isValidUuid } from "@/lib/utils";

const ALLOWED_EVENTS = new Set([
  "profile_view",
  "phone_click",
  "whatsapp_click",
]);

const BOT_UA_REGEX =
  /\b(bot|crawl|crawler|spider|headless|headlesschrome|phantomjs|puppeteer|playwright|selenium|curl|wget|python|httpx|axios|node-fetch|postman|insomnia|lighthouse|pagespeed|gtmetrix|pingdom|uptime|slurp|mediapartners)\b/i;

const IP_WINDOW_MS = 60_000;
const MAX_EVENTS_PER_IP_PER_MINUTE = 15;
const DEDUPE_WINDOW_MS = 15_000;
const CLEANUP_INTERVAL_MS = 60_000;
const MAX_MAP_ENTRIES = 5_000;

const ipWindowMap = new Map<string, number[]>();
const dedupeMap = new Map<string, number>();
let lastCleanupAt = 0;

function parseHostFromUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).host.toLowerCase();
  } catch {
    return null;
  }
}

function addHostWithWwwVariant(target: Set<string>, host: string) {
  target.add(host);
  if (host.startsWith("www.")) {
    target.add(host.slice(4));
  } else if (!host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    target.add(`www.${host}`);
  }
}

function isAllowedSameOrigin(request: NextRequest): boolean {
  const allowedHosts = new Set<string>();
  const configuredHost = parseHostFromUrl(
    process.env.NEXT_PUBLIC_SITE_URL?.trim()
  );

  if (process.env.NODE_ENV === "production") {
    if (configuredHost) {
      addHostWithWwwVariant(allowedHosts, configuredHost);
    } else {
      const hostHeader = request.headers.get("host")?.trim().toLowerCase();
      const nextUrlHost = request.nextUrl.host?.toLowerCase();
      if (hostHeader) allowedHosts.add(hostHeader);
      if (nextUrlHost) allowedHosts.add(nextUrlHost);
    }
  } else {
    const siteHost = parseHostFromUrl(getSiteUrl());
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    const hostHeader = request.headers.get("host")?.trim().toLowerCase();
    const nextUrlHost = request.nextUrl.host?.toLowerCase();

    for (const host of [siteHost, forwardedHost, hostHeader, nextUrlHost]) {
      if (host) allowedHosts.add(host);
    }
  }

  if (allowedHosts.size === 0) {
    return false;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (!origin && !referer) {
    return false;
  }

  for (const rawHeader of [origin, referer]) {
    if (!rawHeader) continue;
    try {
      const parsed = new URL(rawHeader);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return false;
      }
      if (!allowedHosts.has(parsed.host.toLowerCase())) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const raw = forwardedFor || realIp || "unknown";
  return raw.slice(0, 64);
}

function cleanupRateLimitMaps(now: number) {
  if (
    now - lastCleanupAt < CLEANUP_INTERVAL_MS &&
    ipWindowMap.size <= MAX_MAP_ENTRIES &&
    dedupeMap.size <= MAX_MAP_ENTRIES
  ) {
    return;
  }

  lastCleanupAt = now;

  for (const [ip, timestamps] of ipWindowMap.entries()) {
    const active = timestamps.filter((ts) => now - ts < IP_WINDOW_MS);
    if (active.length === 0) {
      ipWindowMap.delete(ip);
    } else {
      ipWindowMap.set(ip, active);
    }
  }

  for (const [key, timestamp] of dedupeMap.entries()) {
    if (now - timestamp >= DEDUPE_WINDOW_MS) {
      dedupeMap.delete(key);
    }
  }

  if (ipWindowMap.size > MAX_MAP_ENTRIES) {
    while (ipWindowMap.size > MAX_MAP_ENTRIES) {
      const oldestKey = ipWindowMap.keys().next().value;
      if (oldestKey === undefined) break;
      ipWindowMap.delete(oldestKey);
    }
  }
  if (dedupeMap.size > MAX_MAP_ENTRIES) {
    while (dedupeMap.size > MAX_MAP_ENTRIES) {
      const oldestKey = dedupeMap.keys().next().value;
      if (oldestKey === undefined) break;
      dedupeMap.delete(oldestKey);
    }
  }
}

function isIpRateLimited(ip: string, now: number): boolean {
  const timestamps = ipWindowMap.get(ip) ?? [];
  const active = timestamps.filter((ts) => now - ts < IP_WINDOW_MS);
  if (active.length !== timestamps.length) {
    if (active.length === 0) {
      ipWindowMap.delete(ip);
    } else {
      ipWindowMap.set(ip, active);
    }
  }
  return active.length >= MAX_EVENTS_PER_IP_PER_MINUTE;
}

function isDuplicateEvent(dedupeKey: string, now: number): boolean {
  const lastSeen = dedupeMap.get(dedupeKey);
  return Boolean(lastSeen && now - lastSeen < DEDUPE_WINDOW_MS);
}

function recordTrackingAttempt(ip: string, dedupeKey: string, now: number) {
  const existing = ipWindowMap.get(ip) ?? [];
  const active = existing.filter((ts) => now - ts < IP_WINDOW_MS);
  active.push(now);
  ipWindowMap.delete(ip);
  ipWindowMap.set(ip, active);

  dedupeMap.delete(dedupeKey);
  dedupeMap.set(dedupeKey, now);
}

export async function POST(request: NextRequest) {
  if (!isAllowedSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const userAgent = request.headers.get("user-agent") ?? "";
  if (BOT_UA_REGEX.test(userAgent)) {
    return new NextResponse(null, { status: 204 });
  }

  const trackingSecret = process.env.TRACKING_SECRET?.trim();
  if (!trackingSecret) {
    console.error(
      "[track] Server misconfiguration: TRACKING_SECRET is not configured"
    );
    return NextResponse.json(
      { error: "Server misconfiguration" },
      { status: 500 }
    );
  }

  const now = Date.now();
  cleanupRateLimitMaps(now);
  const clientIp = getClientIp(request);

  if (isIpRateLimited(clientIp, now)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    if (rawText.length > 1024) {
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { technicianId, eventType } = body as {
    technicianId?: unknown;
    eventType?: unknown;
  };

  if (
    typeof technicianId !== "string" ||
    !isValidUuid(technicianId) ||
    typeof eventType !== "string" ||
    !ALLOWED_EVENTS.has(eventType)
  ) {
    return NextResponse.json(
      { error: "Invalid technicianId or eventType" },
      { status: 400 }
    );
  }

  const dedupeKey = `${clientIp}:${technicianId}:${eventType}`;
  if (isDuplicateEvent(dedupeKey, now)) {
    return new NextResponse(null, { status: 204 });
  }

  recordTrackingAttempt(clientIp, dedupeKey, now);

  try {
    const supabase = createPublicClient();
    const { error } = await supabase.rpc("track_technician_event", {
      p_technician_id: technicianId,
      p_event_type: eventType,
      p_tracking_secret: trackingSecret,
    });

    if (error) {
      console.error("[track] track_technician_event error:", error.message);
      return NextResponse.json({ error: "Tracking failed" }, { status: 500 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("[track] Unexpected error:", err);
    return NextResponse.json({ error: "Tracking failed" }, { status: 500 });
  }
}
