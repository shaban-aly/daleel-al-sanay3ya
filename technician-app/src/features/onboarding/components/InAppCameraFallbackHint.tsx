"use client";

import { Info } from "lucide-react";

export function InAppCameraFallbackHint() {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed text-foreground text-start"
    >
      <Info
        className="mt-0.5 size-4 shrink-0 text-warning-text"
        strokeWidth={2}
        aria-hidden="true"
      />
      <p>
        إذا لم تستجب الكاميرا داخل التطبيق، اضغط «تغيير أو اختيار من الجهاز» لاختيار صورة
        البطاقة من المعرض.
      </p>
    </div>
  );
}
