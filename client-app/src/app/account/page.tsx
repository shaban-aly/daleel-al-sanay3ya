import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ShieldAlert, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  AccountProfileForm,
  AccountReviewsList,
  ClientSignOutButton,
} from "@/features/client-auth";
import {
  getCurrentClientProfile,
  getMyClientReviews,
} from "@/features/client-auth/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حسابي",
  description: "إدارة بيانات حساب العميل والتقييمات في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

interface AccountPageProps {
  searchParams: Promise<{ passwordUpdated?: string }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams;
  const {
    user,
    profile,
    blockedRole,
    roleVerificationFailed,
    profileSyncError,
  } = await getCurrentClientProfile();

  if (roleVerificationFailed || profileSyncError) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر تحميل بيانات الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            حدث خطأ مؤقت أثناء التحقق من الحساب أو مزامنة البيانات. يرجى المحاولة مرة أخرى أو تسجيل الخروج.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/account"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
            >
              إعادة المحاولة
            </Link>
            <ClientSignOutButton fullWidth showIcon={false} />
          </div>
        </div>
      </div>
    );
  }

  if (blockedRole) {
    redirect(`/login?error=wrong_role_${blockedRole}`);
  }

  if (!user) {
    redirect("/login?next=/account");
  }

  if (!profile) {
    redirect("/complete-profile?next=/account");
  }

  if (profile.is_deleted) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر الوصول إلى الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            تم حذف هذا الحساب أو لم يعد متاحاً للاستخدام.
          </p>
          <ClientSignOutButton fullWidth showIcon={false} />
        </div>
      </div>
    );
  }

  const reviews = await getMyClientReviews(user.id);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10 pb-24 lg:pb-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            <span>العودة للدليل</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            مرحباً، {profile.full_name}
          </h1>
        </div>

        <ClientSignOutButton className="min-h-10 px-4 py-2 text-sm" />
      </div>

      {params.passwordUpdated === "1" && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 text-action" aria-hidden="true" />
          <span>تم تحديث كلمة المرور بنجاح.</span>
        </div>
      )}

      {!profile.profile_completed && !profile.is_banned && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/15 p-4 text-xs sm:text-sm font-semibold text-foreground">
          <span>حسابك لم يكتمل بعد — أكمل بياناتك لتتمكن من تقييم الصنايعية.</span>
          <Link
            href="/complete-profile?next=/account"
            className="inline-flex min-h-9 items-center rounded-lg bg-warning px-3 py-1.5 text-xs font-bold text-on-warning hover:opacity-90 transition-opacity"
          >
            إكمال البيانات الآن
          </Link>
        </div>
      )}

      <AccountProfileForm profile={profile} />
      <AccountReviewsList reviews={reviews} isBanned={profile.is_banned} />
    </div>
  );
}
