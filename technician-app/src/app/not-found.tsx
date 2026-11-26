import Link from "next/link";
import { Wrench, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-elevated border border-border text-accent mb-6 shadow-sm">
        <Wrench className="size-10" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
        الصفحة غير موجودة (
        <span dir="ltr" className="tabular-nums">
          404
        </span>
        )
      </h1>

      <p className="mt-3 max-w-md text-sm sm:text-base text-muted-foreground leading-relaxed">
        عفواً، الرابط الذي تحاول الوصول إليه غير موجود أو تم نقله. يمكنك العودة
        إلى بوابة الصنايعية الرئيسية.
      </p>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-base font-semibold text-on-accent transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] motion-reduce:transform-none select-none shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Home className="size-5" aria-hidden="true" />
          <span>العودة لبوابة الصنايعية</span>
        </Link>
      </div>
    </div>
  );
}
