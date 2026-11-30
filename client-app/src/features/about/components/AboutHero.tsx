import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Phone,
  LayoutGrid,
  UserPlus,
} from "lucide-react";
import { getTechnicianPortalUrl } from "@/lib/constants";

export function AboutHero() {
  const portalUrl = getTechnicianPortalUrl();

  return (
    <section className="relative overflow-hidden border-b border-border bg-card/40 backdrop-blur-xs py-12 sm:py-16 lg:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 60% at 50% -20%, color-mix(in srgb, var(--accent) 10%, transparent), transparent)",
        }}
      />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* مسار التنقل */}
        <nav aria-label="مسار التصفح" className="mb-6 flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-accent">
            الرئيسية
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-foreground">عن دليل الصنايعية</span>
        </nav>

        <div className="max-w-3xl">
          <h1 className="text-3xl font-black tracking-normal text-foreground sm:text-4xl lg:text-5xl leading-tight">
            دليل الصنايعية — منصة صُنعت بأيدي وفكر شباب السويس
          </h1>

          <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted-foreground">
            مبادرة محلية مستقلة انطلقت من قلب محافظة السويس، بهدف توفير دليل حديث، مجاني، وموثوق يربط كل بيت بأمهر وأشطر الفنيين و الصنايعية بدون وسيط وبدون أي عمولات.
          </p>

          {/* شارات الثقة السريعة */}
          <div className="mt-8 flex flex-wrap gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs sm:text-sm font-bold text-foreground shadow-xs">
              <MapPin className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <span>بأيدي شباب السويس</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs sm:text-sm font-bold text-foreground shadow-xs">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
              </span>
              <span>مجاني بالكامل وبلا وسطاء</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs sm:text-sm font-bold text-foreground shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <span>فنيون معتمدون بالسويس</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs sm:text-sm font-bold text-foreground shadow-xs">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
                <Phone className="size-3" aria-hidden="true" />
              </span>
              <span>اتصال وواتساب مباشر</span>
            </span>
          </div>

          {/* أزرار الإجراء السريع */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/categories"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-base font-bold text-on-accent transition-all hover:opacity-90 active:scale-[0.99]"
            >
              <LayoutGrid className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>تصفح كل التخصصات</span>
            </Link>

            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-2.5 text-base font-bold text-foreground transition-all hover:border-accent hover:text-accent active:scale-[0.99]"
            >
              <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>انضم كفني في الدليل</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
