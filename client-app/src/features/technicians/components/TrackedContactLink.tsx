"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { trackTechnicianClientEvent } from "../lib/tracking";

export interface TrackedContactLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  technicianId: string;
  eventType: "phone_click" | "whatsapp_click";
  isContactOverridden?: boolean;
}

/**
 * رابط تواصل (اتصال أو واتساب) يسجل النقرة عبر sendBeacon/keepalive دون منع الانتقال
 */
export function TrackedContactLink({
  technicianId,
  eventType,
  isContactOverridden,
  onClick,
  children,
  ...anchorProps
}: TrackedContactLinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (isContactOverridden === true) {
      return;
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("src") === "tech_preview") {
        return;
      }
    }
    trackTechnicianClientEvent(technicianId, eventType);
  };

  return (
    <a {...anchorProps} onClick={handleClick}>
      {children}
    </a>
  );
}
