import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClientAuthForm } from "@/features/client-auth";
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
          <ClientAuthForm
            nextPath={nextPath}
            initialError={params.error || "restricted"}
            initialMode={initialMode}
          />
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
