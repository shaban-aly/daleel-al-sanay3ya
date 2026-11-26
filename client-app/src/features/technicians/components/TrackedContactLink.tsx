"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { trackTechnicianClientEvent } from "../lib/tracking";

export interface TrackedContactLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  technicianId: string;
  eventType: "phone_click" | "whatsapp_click";
}

/**
 * رابط تواصل (اتصال أو واتساب) يسجل النقرة عبر sendBeacon/keepalive دون منع الانتقال
 */
export function TrackedContactLink({
  technicianId,
  eventType,
  onClick,
  children,
  ...anchorProps
}: TrackedContactLinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    trackTechnicianClientEvent(technicianId, eventType);
  };

  return (
    <a {...anchorProps} onClick={handleClick}>
      {children}
    </a>
  );
}
