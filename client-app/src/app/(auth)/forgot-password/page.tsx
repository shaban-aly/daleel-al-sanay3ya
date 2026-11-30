import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthErrorCard, ForgotPasswordForm } from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور",
  description: "طلب رابط إعادة تعيين كلمة المرور لحساب العميل في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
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
        title="تعذر التحقق من حالة الحساب"
        description="حدث خطأ مؤقت أثناء التحقق من الجلسة الحالية. يرجى المحاولة مرة أخرى أو تسجيل الخروج."
        retryHref="/forgot-password"
      />
    );
  }

  if (blockedRole) {
    redirect(`/login?error=wrong_role_${blockedRole}`);
  }

  if (user) {
    if (profile?.is_banned || profile?.is_deleted) {
      redirect("/login?error=restricted");
    }

    if (!profile?.profile_completed) {
      redirect("/complete-profile");
    }

    redirect("/account");
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <ForgotPasswordForm />
    </div>
  );
}
