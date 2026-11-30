import { Bookmark, MapPin, Phone, ShieldCheck, Star, Wrench } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

/**
 * بطاقة معاينة توضيحية مطابقة لكارت الصنايعي في الدليل العام للعملاء
 */
export function HeroTechnicianPreviewCard() {
  return (
    <div className="max-w-sm mx-auto lg:ms-auto w-full space-y-2.5 text-start">
      <p className="text-xs font-semibold text-muted-foreground">
        هكذا يظهر حسابك للعملاء في الدليل
      </p>

      <article
        aria-label="نموذج توضيحي لبطاقة صنايعي موثق في دليل السويس"
        className="relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--card-shadow)]"
      >
        <div className="relative aspect-4/3 w-full overflow-hidden bg-linear-to-br from-accent/15 via-elevated to-action/10">
          <img
            src="/images/technician-preview.webp"
            alt="نموذج صورة صنايعي في دليل السويس"
            className="h-full w-full object-cover object-top"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-background/75 via-background/25 to-transparent"
          />

          <div className="absolute start-2.5 top-2.5 z-10">
            <span className="inline-flex items-center gap-1 rounded-full bg-action px-2.5 py-1 text-xs font-bold text-on-action shadow-xs select-none">
              <ShieldCheck className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>موثّق</span>
            </span>
          </div>

          <div className="absolute end-2.5 top-2.5 z-10" aria-hidden="true">
            <span className="flex size-9 items-center justify-center rounded-full border border-border/70 bg-background/85 text-muted-foreground backdrop-blur-xs">
              <Bookmark className="size-4 shrink-0" strokeWidth={2} />
            </span>
          </div>

          <div className="absolute start-2.5 bottom-2.5 z-10">
            <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/90 px-2.5 py-0.5 text-xs font-bold text-foreground shadow-2xs backdrop-blur-md select-none">
              <MapPin className="size-3 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
              <span>حي الأربعين — السويس</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col p-3.5 sm:p-4 text-start">
          <h3 className="truncate text-base sm:text-lg font-bold text-foreground">
            أحمد محمود
          </h3>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold select-none border"
              style={{
                backgroundColor: "color-mix(in srgb, var(--cat-1) 12%, transparent)",
                borderColor: "color-mix(in srgb, var(--cat-1) 25%, transparent)",
                color: "var(--foreground)",
              }}
            >
              <Wrench
                className="size-3.5 shrink-0"
                style={{ color: "var(--cat-1)" }}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>سباك محترف</span>
            </span>

            <span
              className="inline-flex items-center gap-1 rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs font-bold text-foreground select-none"
              aria-label="التقييم 4.9 من 5 من 28 تقييم"
            >
              <Star className="size-3.5 shrink-0 text-warning fill-warning" strokeWidth={2} aria-hidden="true" />
              <span dir="ltr" className="tabular-nums">
                4.9
              </span>
              <span dir="ltr" className="text-muted-foreground font-normal tabular-nums">
                (28)
              </span>
            </span>
          </div>

          <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
            تأسيس وصيانة السباكة الصحية وكشف التسريبات بأحدث المعدات في جميع أحياء السويس.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="border-t border-border bg-background/40 p-2.5 sm:p-3 pointer-events-none select-none"
        >
          <div className="grid grid-cols-2 gap-2">
            <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs sm:text-sm font-bold text-on-accent text-center shadow-xs">
              <Phone className="size-4 shrink-0" strokeWidth={2} />
              <span>اتصال</span>
            </span>
            <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-action px-3 py-2 text-xs sm:text-sm font-bold text-on-action text-center shadow-xs">
              <WhatsAppIcon className="size-4 shrink-0" />
              <span>واتساب</span>
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
