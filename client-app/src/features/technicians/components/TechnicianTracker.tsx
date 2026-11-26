"use client";

import { useEffect } from "react";
import { trackTechnicianClientEvent } from "../lib/tracking";

export interface TechnicianTrackerProps {
  technicianId: string;
}

/**
 * جزيرة عميل صامتة لتسجيل مشاهدة صفحة الصنايعي مرة واحدة يومياً بتوقيت القاهرة
 * وتتجاهل المعاينات القادمة من بوابة الصنايعي (?src=tech_preview)
 */
export function TechnicianTracker({ technicianId }: TechnicianTrackerProps) {
  useEffect(() => {
    if (!technicianId || typeof window === "undefined") return;

    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("src") === "tech_preview") {
      return;
    }

    trackTechnicianClientEvent(technicianId, "profile_view");
  }, [technicianId]);

  return null;
}
