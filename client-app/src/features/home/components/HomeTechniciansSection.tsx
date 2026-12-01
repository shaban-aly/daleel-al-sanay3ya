import Link from "next/link";
import { ShieldCheck, ArrowLeft, LayoutGrid, UserPlus } from "lucide-react";
import { TechnicianPortalLink } from "@/components/layout";
import { TechnicianCard } from "@/features/technicians";
import { getTechnicianPortalUrl } from "@/lib/constants";
import type { PublicTechnician } from "@/features/technicians/types";

export interface HomeTechniciansSectionProps {
  technicians: PublicTechnician[];
}

export function HomeTechniciansSection({
  technicians,
}: HomeTechniciansSectionProps) {
  const hasTechnicians = Boolean(technicians && technicians.length > 0);
  const portalUrl = getTechnicianPortalUrl();

  return (
    <section aria-labelledby="home-technicians-title" className="space-y-6">
      {/* رأس السكشن */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 text-start">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
            </span>
            <span>فنيون معتمدون في السويس</span>
          </div>
          <h2
            id="home-technicians-title"
            className="text-xl sm:text-2xl font-bold text-foreground"
          >
            أحدث الصنايعية <span className="text-accent">المعتمدين</span> بالسويس
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            صنايعية تم التحقق من هوياتهم الشخصية لضمان تواصل مباشر وآمن
          </p>
        </div>

        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-accent-text hover:underline decoration-accent-text underline-offset-4 self-start sm:self-auto"
        >
          <span>تصفح حسب المهنة</span>
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {hasTechnicians ? (
        <>
          {/* شبكة كروت الصنايعية المشتركة */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {technicians.map((technician, idx) => (
              <TechnicianCard
                key={technician.id}
                technician={technician}
                priority={idx < 3}
              />
            ))}
          </div>

          {/* زر استعراض كل الصنايعية */}
          <div className="text-center pt-2">
            <Link
              href="/categories"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-elevated border border-border px-6 py-2.5 text-sm sm:text-base font-semibold text-foreground hover:bg-popover transition-all shadow-xs active:scale-[0.98]"
            >
              <span>تصفح جميع الصنايعية حسب المهنة</span>
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </>
      ) : (
        /* كارت الحالة الفارغة الدافئة والراقية عند عدم توفر صنايعية حالياً */
        <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-card p-8 sm:p-12 text-center space-y-4 shadow-2xs">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base sm:text-lg font-bold text-foreground">
              جاري اعتماد المزيد من الصنايعية بالسويس
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              يقوم فريق دليل الصنايعية بمراجعة طلبات الانضمام والتحقق من هوية الفنيين لضمان تجربة آمنة ومباشرة لأهل السويس.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/categories"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity shadow-xs active:scale-[0.98]"
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              <span>استعراض جميع التخصصات</span>
            </Link>

            <TechnicianPortalLink
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-elevated border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-popover transition-colors shadow-2xs active:scale-[0.98]"
            >
              <UserPlus className="size-4 text-accent" aria-hidden="true" />
              <span>انضم كصنايعي معتمد</span>
            </TechnicianPortalLink>
          </div>
        </div>
      )}
    </section>
  );
}
