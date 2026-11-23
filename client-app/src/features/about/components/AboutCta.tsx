import Link from "next/link";
import { UserPlus, LayoutGrid } from "lucide-react";
import { getTechnicianPortalUrl } from "@/lib/constants";

export function AboutCta() {
  const portalUrl = getTechnicianPortalUrl();

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-accent/30 bg-accent/5 p-8 sm:p-12 text-center">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              ابدأ تجربتك الآن في دليل الصنايعية
            </h2>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              سواء كنت تبحث عن فني موثوق لمنزلك، أو حرفياً تريد مضاعفة فرص عملك في السويس، مكانك معنا اليوم.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-base font-bold text-on-accent transition-all hover:opacity-90 active:scale-[0.99]"
              >
                <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>انضم كصنايعي في الدليل</span>
              </a>

              <Link
                href="/categories"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-2.5 text-base font-bold text-foreground transition-all hover:border-accent hover:text-accent active:scale-[0.99]"
              >
                <LayoutGrid className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>تصفح كل التخصصات</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
