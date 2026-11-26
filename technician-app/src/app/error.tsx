"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 py-12 bg-background">
      <div className="w-full max-w-md rounded-[var(--radius-card)] bg-card border border-border p-6 sm:p-8 shadow-[var(--card-shadow)] space-y-5">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertTriangle className="size-8" strokeWidth={1.8} aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            حدث خطأ غير متوقع
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            تعذر تحميل هذه الصفحة حالياً بسبب مشكلة مؤقتة في الاتصال. يمكنك
            المحاولة مرة أخرى أو العودة لبوابة الدخول.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] motion-reduce:transform-none cursor-pointer select-none shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>

          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-elevated px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Home className="size-4" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
