"use client";

import { RefreshCw } from "lucide-react";

export function OfflineReloadButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-accent px-6 text-base font-semibold text-on-accent transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      <RefreshCw className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>إعادة المحاولة</span>
    </button>
  );
}
