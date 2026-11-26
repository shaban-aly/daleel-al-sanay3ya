import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { ClientSignOutButton, ForgotPasswordForm } from "@/features/client-auth";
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
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر التحقق من حالة الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            حدث خطأ مؤقت أثناء التحقق من الجلسة الحالية. يرجى المحاولة مرة أخرى أو تسجيل الخروج.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/forgot-password"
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
