import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { isValidUuid } from "@/lib/utils";

const ALLOWED_EVENTS = new Set([
  "profile_view",
  "phone_click",
  "whatsapp_click",
]);

const BOT_UA_REGEX =
  /\b(bot|crawl|crawler|spider|headless|headlesschrome|phantomjs|puppeteer|playwright|selenium|curl|wget|python|httpx|axios|node-fetch|postman|insomnia|lighthouse|pagespeed|gtmetrix|pingdom|uptime|slurp|mediapartners)\b/i;

function isAllowedSameOrigin(request: NextRequest): boolean {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const hostHeader = request.headers.get("host")?.trim().toLowerCase();
  const nextUrlHost = request.nextUrl.host?.toLowerCase();

  const allowedHosts = new Set(
    [forwardedHost, hostHeader, nextUrlHost].filter((v): v is string =>
      Boolean(v)
    )
  );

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

  let body: unknown;
  try {
    body = await request.json();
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
