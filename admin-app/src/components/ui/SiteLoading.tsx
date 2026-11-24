import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export function SiteLoading() {
  return (
    <div
      role="status"
      aria-label="جاري التحميل"
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-linear-to-b from-background to-card px-4"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span
          aria-hidden
          className="absolute inset-0 animate-spin rounded-full border-4 border-accent/20 border-t-accent motion-reduce:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/favicon-96x96.png"
          alt={APP_NAME}
          width={96}
          height={96}
          className="h-16 w-16 object-contain"
        />
      </div>
      <div className="text-center">
        <p className="font-heading text-2xl font-extrabold text-foreground">
          {APP_NAME}
        </p>
        <p className="mt-1 text-base text-muted">
          {APP_TAGLINE.replace(`${APP_NAME} — `, "")}
        </p>
      </div>
    </div>
  );
}
