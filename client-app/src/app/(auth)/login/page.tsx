import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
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
  const { user, profile } = await getCurrentClientProfile();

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

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <ClientAuthForm
        nextPath={nextPath}
        initialError={params.error}
        initialMode={initialMode}
      />
    </div>
  );
}
