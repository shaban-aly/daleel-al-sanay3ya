export type TechnicianTrackEventType =
  | "profile_view"
  | "phone_click"
  | "whatsapp_click";

type GtagFunction = (
  command: "event",
  eventName: string,
  params?: Record<string, string>
) => void;

type FbqFunction = (
  command: "track",
  eventName: string,
  params?: Record<string, unknown>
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

function sendMetaPixelEvent(
  eventType: TechnicianTrackEventType,
  technicianId: string
): void {
  if (typeof window === "undefined") return;
  const fbq = (window as Window & { fbq?: FbqFunction }).fbq;
  if (typeof fbq !== "function") return;

  if (eventType === "profile_view") {
    fbq("track", "ViewContent", {
      content_ids: [technicianId],
      content_type: "technician",
    });
    return;
  }

  fbq("track", "Contact", {
    content_name: eventType,
    content_ids: [technicianId],
  });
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
  } catch {
    // تجاهل أخطاء التخزين المؤقت في وضع التصفح الخفي المقيد
  }

  const payload = JSON.stringify({ technicianId, eventType });

  try {
    if (eventType === "profile_view") {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      })
        .then((res) => {
          if (res.ok) {
            try {
              window.sessionStorage.setItem(dedupeKey, "1");
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    } else {
      let sent = false;
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        sent = navigator.sendBeacon("/api/track", blob);
      }

      if (sent) {
        try {
          window.sessionStorage.setItem(dedupeKey, "1");
        } catch {
          // ignore
        }
      } else {
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        })
          .then((res) => {
            if (res.ok) {
              try {
                window.sessionStorage.setItem(dedupeKey, "1");
              } catch {
                // ignore
              }
            }
          })
          .catch(() => {});
      }
    }
  } catch {
    // التتبع غير مانع لتجربة المستخدم
  }

  sendGtagEvent(eventType, technicianId);
  sendMetaPixelEvent(eventType, technicianId);
}
