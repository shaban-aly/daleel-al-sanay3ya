import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري تحميل الصفحة"
      className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6"
    >
      <span className="sr-only">جاري تحميل المحتوى، يرجى الانتظار…</span>

      <Skeleton className="h-24 w-full border border-border" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <Skeleton className="h-44 w-full border border-border" />
        <Skeleton className="h-44 w-full border border-border" />
        <Skeleton className="h-44 w-full border border-border md:col-span-2 lg:col-span-1" />
      </div>

      <Skeleton className="h-64 w-full border border-border" />
    </div>
  );
}
