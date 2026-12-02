import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import {
  AccountProfileForm,
  AccountReviewsList,
  AuthErrorCard,
  AuthRestrictedCard,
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
      <AuthErrorCard
        title="تعذر تحميل بيانات الحساب"
        description="حدث خطأ مؤقت أثناء التحقق من الحساب أو مزامنة البيانات. يرجى المحاولة مرة أخرى أو تسجيل الخروج."
        retryHref="/account"
      />
    );
  }

  if (blockedRole) {
    redirect(`/login?error=wrong_role_${blockedRole}`);
  }

  if (!user || !profile) {
    redirect("/login?next=/account");
  }

  if (profile.is_deleted) {
    return (
      <AuthRestrictedCard
        title="تعذر الوصول إلى الحساب"
        description="تم حذف هذا الحساب أو لم يعد متاحاً للاستخدام."
      />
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

      <AccountProfileForm profile={profile} />
      <AccountReviewsList reviews={reviews} isBanned={profile.is_banned} />
    </div>
  );
}
