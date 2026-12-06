import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import { buildAvatarUrl } from "@/lib/storage";
import { formatArabicDate, formatPhoneNumber } from "@/lib/utils";
import { FavoriteButton } from "@/features/favorites";
import {
  TechnicianReviewsSection,
  type PublicReview,
  type RatingBreakdownRow,
} from "@/features/reviews";
import type { PublicTechnician } from "../types";
import { CopyPhoneButton } from "./CopyPhoneButton";
import { TechnicianHeroImage } from "./TechnicianHeroImage";
import { StickyProfileBar } from "./StickyProfileBar";
import { ShareButtons } from "./ShareButtons";
import { CompactRelatedTechnicians } from "./CompactRelatedTechnicians";
import { TechnicianTracker } from "./TechnicianTracker";

export interface TechnicianProfileViewProps {
  technician: PublicTechnician;
  relatedTechnicians?: PublicTechnician[];
  initialReviews?: PublicReview[];
  ratingBreakdown?: RatingBreakdownRow[];
  categorySlug?: string;
  categorySortOrder?: number;
}

/**
 * العمود الرئيسي لملف الصنايعي يضم مسار التنقل، كارت الهيرو، نبذة العمل، التقييمات، وبطاقة الطمأنينة
 */
export function TechnicianProfileView({
  technician,
  relatedTechnicians = [],
  initialReviews = [],
  ratingBreakdown,
  categorySlug,
  categorySortOrder = 0,
}: TechnicianProfileViewProps) {
  const avatarSrc = buildAvatarUrl(technician.avatar_url);
  const joinedDate = formatArabicDate(technician.created_at);
  const formattedPhone = formatPhoneNumber(technician.phone);
  const isOverridden = technician.is_contact_overridden === true;
  const categoryUrl = categorySlug ? `/categories/${categorySlug}` : "/categories";

  return (
    <div className="flex flex-col gap-6 pb-24 lg:pb-6">
      <TechnicianTracker technicianId={technician.id} />
      {/* 1. مسار التنقل (Breadcrumbs) */}
      <nav
        aria-label="مسار التنقل"
        className="flex items-center gap-2 text-xs font-semibold text-muted-foreground flex-wrap"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1 hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          <span>الرئيسية</span>
        </Link>
        <span className="text-border" aria-hidden="true">/</span>
        <Link
          href={categoryUrl}
          className="hover:text-foreground transition-colors"
        >
          {technician.category_name}
        </Link>
        <span className="text-border" aria-hidden="true">/</span>
        <span className="text-foreground max-w-[200px] sm:max-w-none truncate font-bold">
          {technician.full_name}
        </span>
      </nav>

      {/* 2. كارت الهيرو الشامل */}
      <section
        aria-label={`الملف الشخصي لـ ${technician.full_name}`}
        className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--card-shadow)] flex flex-col"
      >
        {/* صورة الصنايعي في المنتصف */}
        <TechnicianHeroImage
          avatarUrl={avatarSrc}
          name={technician.full_name}
          categoryName={technician.category_name}
          categorySortOrder={categorySortOrder}
        />

        {/* اسم الصنايعي وشارة التوثيق */}
        <div className="flex flex-col items-center justify-center px-6 pt-5 pb-4 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {technician.full_name}
            </h1>
            {technician.is_verified === true && (
              <span className="inline-flex items-center gap-1 rounded-full bg-action text-on-action px-3 py-1 text-xs font-bold shadow-xs">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                <span>موثّق</span>
              </span>
            )}
            {technician.reviews_count > 0 && (
              <a
                href="#reviews"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-elevated px-3 py-1 text-xs font-bold text-foreground hover:border-accent transition-colors"
              >
                <Star className="size-3.5 text-warning fill-warning" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums font-mono">
                  {Number(technician.avg_rating).toFixed(1)}
                </span>
                <span dir="ltr" className="text-muted-foreground font-normal tabular-nums font-mono">
                  ({technician.reviews_count})
                </span>
              </a>
            )}
          </div>
        </div>

        {/* فوتر كارت الهيرو: شريط معلومات التخصص، المنطقة، وتاريخ الانضمام */}
        <div className="border-t border-border bg-background/50 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2.5">
            {/* التخصص والمنطقة */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href={categoryUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-card border border-border px-3 py-1 text-xs font-bold text-foreground hover:border-accent hover:text-accent transition-colors"
              >
                <Briefcase className="size-3.5 text-accent" aria-hidden="true" />
                <span>{technician.category_name}</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-lg bg-card border border-border px-3 py-1 text-xs font-bold text-muted-foreground">
                <MapPin className="size-3.5 text-accent" aria-hidden="true" />
                <span>{technician.area_name}</span>
              </span>
            </div>

            {/* تاريخ الانضمام */}
            {joinedDate && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-medium">
                <Calendar className="size-3.5" aria-hidden="true" />
                <span>
                  انضم في{" "}
                  <span className="tabular-nums">
                    {joinedDate}
                  </span>
                </span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* شريط رقم الهاتف والنسخ السريع للموبايل */}
      <section
        aria-label={isOverridden ? "رقم التواصل المعتمد" : "رقم الهاتف المباشر"}
        className="lg:hidden flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-card px-4 py-3 shadow-[var(--card-shadow)]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <Phone className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-medium text-muted-foreground">
              {isOverridden ? "رقم التواصل المعتمد" : "رقم الهاتف المباشر"}
            </span>
            <bdi
              className="font-mono text-base font-extrabold text-foreground tabular-nums"
              dir="ltr"
            >
              {formattedPhone}
            </bdi>
          </div>
        </div>
        <CopyPhoneButton phone={technician.phone} size="sm" />
      </section>

      {/* 3. سكشن «عن الصنايعي وشغله» */}
      <section
        aria-label="عن الصنايعي وشغله"
        className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-3"
      >
        <div className="flex items-center gap-2">
          <UserCheck className="size-4 text-accent" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">عن الصنايعي وشغله</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line text-start">
          {technician.bio || "فني معتمد ومتاح لتنفيذ الأعمال والخدمات المطلوبة بالسويس بأعلى معايير الدقة والأمانة."}
        </p>
      </section>

      {/* 4. سكشن «بيانات اتصال معتمدة ومراجعة» */}
      <section
        aria-label={
          isOverridden ? "بيانات تواصل معتمدة ومراجعة" : "بيانات اتصال معتمدة ومراجعة"
        }
        className="rounded-[var(--radius-card)] border border-border/80 bg-card/60 p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-action text-on-action shadow-2xs">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-foreground">
              {isOverridden
                ? "بيانات تواصل معتمدة ومراجعة"
                : "بيانات اتصال معتمدة ومراجعة"}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {isOverridden
                ? "تمت مراجعة بيانات الفني في الدليل، ويتم التنسيق والتواصل مجاناً عبر فريق خدمة عملاء دليل الصنايعية بالسويس بدون أي عمولات."
                : "تمت مراجعة أرقام الهاتف وبيانات الهوية لاعتماد الحساب في الدليل وضمان تواصل مباشر بدون أي وسيط أو عمولات في محافظة السويس."}
            </p>
          </div>
        </div>
      </section>

      {/* 5. تقييمات العملاء ونموذج إضافة تقييم */}
      <TechnicianReviewsSection
        technicianId={technician.id}
        avgRating={technician.avg_rating}
        reviewsCount={technician.reviews_count}
        initialReviews={initialReviews}
        ratingBreakdown={ratingBreakdown}
      />

      {/* 6. حفظ ومشاركة الصفحة على الموبايل */}
      <section aria-label="خيارات حفظ ومشاركة بروفايل الصنايعي" className="flex flex-col items-center gap-3 lg:hidden">
        <div className="w-full max-w-xs">
          <FavoriteButton technicianId={technician.id} variant="profile" />
        </div>
        <ShareButtons
          technicianId={technician.id}
          name={technician.full_name}
          categoryName={technician.category_name}
          technicianTitle={technician.category_technician_title}
          areaName={technician.area_name}
        />
      </section>

      {/* 6. قائمة الصنايعية المشابهين على الموبايل */}
      {relatedTechnicians.length > 0 && (
        <div className="lg:hidden">
          <CompactRelatedTechnicians
            technicians={relatedTechnicians}
            categoryName={technician.category_plural_title}
            categorySlug={categorySlug}
            categorySortOrder={categorySortOrder}
          />
        </div>
      )}

      {/* 7. الشريط السفلي الملتصق للموبايل */}
      <StickyProfileBar
        technicianId={technician.id}
        phone={technician.phone}
        whatsapp={technician.whatsapp}
        fullName={technician.full_name}
        isContactOverridden={technician.is_contact_overridden}
        categoryName={technician.category_name}
        areaName={technician.area_name}
      />
    </div>
  );
}
