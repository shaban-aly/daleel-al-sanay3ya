import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AuthErrorCard,
  AuthRestrictedCard,
  CompleteProfileForm,
} from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";
import { getSafeNextPath } from "@/features/client-auth/sync-profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إكمال بيانات الحساب",
  description: "تأكيد الاسم وإضافة رقم الهاتف الاختياري لحساب العميل.",
  robots: { index: false, follow: false },
};

interface CompleteProfilePageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function CompleteProfilePage({
  searchParams,
}: CompleteProfilePageProps) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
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
        retryHref={`/complete-profile?next=${encodeURIComponent(safeNext)}`}
      />
    );
  }

  if (blockedRole) {
    redirect(`/login?error=wrong_role_${blockedRole}`);
  }

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }

  if (profile?.is_banned || profile?.is_deleted) {
    return (
      <AuthRestrictedCard
        title="الحساب مقيد من قِبل الإدارة"
        description={
          profile.banned_reason ||
          "تم تقييد هذا الحساب ولا يمكن إكمال بياناته أو إضافة تقييمات."
        }
      />
    );
  }

  if (profile?.profile_completed) {
    redirect(safeNext);
  }

  const fallbackName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "") ||
    (typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name
      : "") ||
    user.email?.split("@")[0] ||
    "عميل الدليل";

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <CompleteProfileForm
        initialName={fallbackName}
        initialPhone={profile?.phone}
        email={profile?.email || user.email || ""}
        nextPath={safeNext}
      />
    </div>
  );
}
