import Link from "next/link";
import { LayoutGrid, Users, ShieldCheck, ArrowRight } from "lucide-react";

export interface CategoryHeaderProps {
  categoriesCount: number;
  totalTechnicians: number;
  activeCount: number;
}

export function CategoryHeader({
  categoriesCount,
  totalTechnicians,
  activeCount,
}: CategoryHeaderProps) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* مسار التصفح (Breadcrumb) مع رابط العودة للرئيسية */}
      <nav aria-label="مسار التصفح" className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>الرئيسية</span>
        </Link>
        <span className="text-border" aria-hidden="true">/</span>
        <span className="text-foreground">التصنيفات والمهن</span>
      </nav>

      {/* العنوان والوصف الرئيسي */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <LayoutGrid className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">
            التصنيفات والمهن الحرفية بالسويس
          </h1>
        </div>
        <p className="max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
          تصفح جميع التخصصات المتاحة في دليل الصنايعية وتواصل مباشرة مع أمهر الفنيين المعتمدين والموثقين.
        </p>
      </div>

      {/* شارات الإحصائيات السريعة */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs">
          <LayoutGrid className="size-3.5 text-accent" aria-hidden="true" />
          <span>
            <span dir="ltr" className="tabular-nums font-mono">{categoriesCount}</span> تخصص متاح
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs">
          <span className="inline-flex size-4.5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
            <Users className="size-3" aria-hidden="true" />
          </span>
          <span>
            <span dir="ltr" className="tabular-nums font-mono">{totalTechnicians}</span> صنايعي موثّق
          </span>
        </div>

        {activeCount > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/5 px-3 py-1.5 text-xs font-bold text-accent">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span>
              <span dir="ltr" className="tabular-nums font-mono">{activeCount}</span> مهنة بها صنايعية جاهزون
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
