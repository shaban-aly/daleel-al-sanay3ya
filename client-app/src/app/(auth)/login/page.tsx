import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { ClientAuthForm, ClientSignOutButton } from "@/features/client-auth";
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
  }>;
}

export default async function ClientLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const initialMode = params.tab === "signup" ? "signup" : "login";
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
            تعذر التحقق من صلاحية الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            حدث خطأ مؤقت أثناء التحقق من الحساب أو مزامنة البيانات. يرجى المحاولة مرة أخرى أو تسجيل الخروج لاستخدام حساب آخر.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href={
                params.next
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : "/login"
              }
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
            >
              إعادة المحاولة
            </Link>
            <ClientSignOutButton
              fullWidth
              label="تسجيل الخروج"
              showIcon={false}
            />
          </div>
        </div>
      </div>
    );
  }

  if (user) {
    if (profile?.is_banned || profile?.is_deleted) {
      return (
        <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
          <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
              <ShieldAlert className="size-6" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-foreground">
              {profile.is_deleted
                ? "تم حذف هذا الحساب"
                : "الحساب مقيد من قِبل الإدارة"}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {profile.banned_reason ||
                (profile.is_deleted
                  ? "تم حذف هذا الحساب ولا يمكن استخدامه لتسجيل الدخول."
                  : "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تسجيل الدخول.")}
            </p>
            <ClientSignOutButton
              fullWidth
              label="تسجيل الخروج واستخدام حساب آخر"
              showIcon={false}
            />
          </div>
        </div>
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
      />
    </div>
  );
}
