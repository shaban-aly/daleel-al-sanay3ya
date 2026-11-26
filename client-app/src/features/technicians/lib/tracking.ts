export type TechnicianTrackEventType =
  | "profile_view"
  | "phone_click"
  | "whatsapp_click";

type GtagFunction = (
  command: "event",
  eventName: string,
  params?: Record<string, string>
) => void;

function getCairoDateString(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function sendGtagEvent(
  eventType: TechnicianTrackEventType,
  technicianId: string
): void {
  if (typeof window === "undefined") return;
  const gtag = (window as Window & { gtag?: GtagFunction }).gtag;
  if (typeof gtag === "function") {
    gtag("event", eventType, {
      technician_id: technicianId,
    });
  }
}

export function trackTechnicianClientEvent(
  technicianId: string,
  eventType: TechnicianTrackEventType
): void {
  if (typeof window === "undefined" || !technicianId) return;

  const dedupeKey = `track:${technicianId}:${eventType}:${getCairoDateString()}`;

  try {
    if (window.sessionStorage.getItem(dedupeKey)) {
      return;
    }
    window.sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // تجاهل أخطاء التخزين المؤقت في وضع التصفح الخفي المقيد
  }

  const payload = JSON.stringify({ technicianId, eventType });

  try {
    let sent = false;
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      sent = navigator.sendBeacon("/api/track", blob);
    }

    if (!sent) {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // التتبع غير مانع لتجربة المستخدم
  }

  sendGtagEvent(eventType, technicianId);
}
