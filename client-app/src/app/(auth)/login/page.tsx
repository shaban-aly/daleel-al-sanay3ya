import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AuthErrorCard,
  AuthRestrictedCard,
  ClientAuthForm,
} from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";
import {
  getSafeNextPath,
  resolveSafePostAuthPath,
} from "@/features/client-auth/sync-profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسجيل دخول العميل",
  description: "سجل دخولك في دليل الصنايعية لإضافة تقييماتك وإدارة حسابك.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
    tab?: string;
    method?: string;
  }>;
}

export default async function ClientLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const initialMode = params.tab === "signup" ? "signup" : "login";
  const initialMethod = params.method === "email" ? "email" : "google";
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
        title="تعذر التحقق من صلاحية الحساب"
        description="حدث خطأ مؤقت أثناء التحقق من الحساب أو مزامنة البيانات. يرجى المحاولة مرة أخرى أو تسجيل الخروج لاستخدام حساب آخر."
        retryHref={
          params.next ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"
        }
        signOutLabel="تسجيل الخروج"
      />
    );
  }

  if (user) {
    if (profile?.is_banned || profile?.is_deleted) {
      return (
        <AuthRestrictedCard
          title={
            profile.is_deleted
              ? "تم حذف هذا الحساب"
              : "الحساب مقيد من قِبل الإدارة"
          }
          description={
            profile.banned_reason ||
            (profile.is_deleted
              ? "تم حذف هذا الحساب ولا يمكن استخدامه لتسجيل الدخول."
              : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تسجيل الدخول.")
          }
          signOutLabel="تسجيل الخروج واستخدام حساب آخر"
        />
      );
    }

    if (!profile?.profile_completed) {
      const validNext = resolveSafePostAuthPath(params.next, "");
      redirect(
        validNext
          ? `/complete-profile?next=${encodeURIComponent(validNext)}`
          : "/complete-profile"
      );
    }

    redirect(resolveSafePostAuthPath(params.next, "/account"));
  }

  const initialError =
    params.error || (blockedRole ? `wrong_role_${blockedRole}` : undefined);

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <ClientAuthForm
        nextPath={nextPath}
        initialError={initialError}
        initialMode={initialMode}
        initialMethod={initialMethod}
      />
    </div>
  );
}
