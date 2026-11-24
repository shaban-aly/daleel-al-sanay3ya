import Link from "next/link";
import { Bookmark, LayoutGrid } from "lucide-react";

export function FavoritesEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4 rounded-[var(--radius-card)] border border-dashed border-border bg-card/60 shadow-2xs">
      {/* أيقونة جمالية بارزة */}
      <div className="flex size-16 sm:size-20 items-center justify-center rounded-3xl bg-accent/10 text-accent border border-accent/15 mb-5 shadow-xs">
        <Bookmark className="size-8 sm:size-10 stroke-[1.8]" aria-hidden="true" />
      </div>

      {/* نصوص الحالة الفارغة */}
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-2">
        قائمة المفضلة فارغة
      </h2>
      <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed mb-6">
        لم تقم بحفظ أي صنايعي في قائمتك بعد. يمكنك الضغط على علامة المفضلة على كارت أي فني للرجوع إليه والتواصل معه بسرعة في أي وقت.
      </p>

      {/* زر التوجيه للتصنيفات */}
      <Link
        href="/categories"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-on-accent transition-all duration-150 hover:opacity-90 active:scale-[0.98] shadow-xs select-none"
      >
        <LayoutGrid className="size-4.5" aria-hidden="true" />
        <span>تصفح التصنيفات والمهن</span>
      </Link>
    </div>
  );
}
