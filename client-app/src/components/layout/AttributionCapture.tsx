"use client";

import { useEffect } from "react";
import { captureAttributionParams } from "@/lib/hooks/useInAppBrowser";

export function AttributionCapture() {
  useEffect(() => {
    captureAttributionParams();
  }, []);

  return null;
}
