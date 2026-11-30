import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, Home } from "lucide-react";
import { OfflineReloadButton } from "@/components/layout";

export const metadata: Metadata = {
  title: "غير متصل بالإنترنت",
  description: "يبدو أنك غير متصل بالإنترنت حالياً. تحقق من الشبكة وحاول مرة أخرى.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <section className="w-full max-w-lg mx-auto px-4 py-12 sm:py-20">
      <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-6 sm:p-8 text-center space-y-6">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-elevated border border-border-strong text-accent">
          <WifiOff className="size-8" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl md:text-2xl font-bold leading-snug text-foreground">
            لا يوجد اتصال بالإنترنت
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            تعذر تحميل الصفحة حالياً. تأكد من اتصالك بالشبكة أو بيانات الهاتف ثم أعد المحاولة.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <OfflineReloadButton />
          <Link
            href="/"
            className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-elevated border border-border-strong px-6 text-base font-semibold text-foreground transition-colors hover:bg-popover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Home className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
