import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { TechnicianCard } from "@/features/technicians";
import type { PublicTechnician } from "@/features/technicians/types";

export interface HomeTechniciansSectionProps {
  technicians: PublicTechnician[];
}

export function HomeTechniciansSection({
  technicians,
}: HomeTechniciansSectionProps) {
  if (!technicians || technicians.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="home-technicians-title" className="space-y-6">
      {/* رأس السكشن */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 text-start">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-action">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            <span>فنيون معتمدون بالرقم القومي</span>
          </div>
          <h2
            id="home-technicians-title"
            className="text-xl sm:text-2xl font-bold text-foreground"
          >
            أحدث الصنايعية <span className="text-accent">الموثقين</span> بالسويس
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            فنيون تم التحقق من هوياتهم الشخصية لضمان تواصل مباشر وآمن
          </p>
        </div>

        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-accent hover:underline decoration-accent underline-offset-4 self-start sm:self-auto"
        >
          <span>تصفح حسب المهنة</span>
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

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
    </section>
  );
}
