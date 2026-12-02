import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, LogOut } from "lucide-react";
import { Button, Card, Skeleton } from "@/components/ui";
import {
  AuthBenefitsPanel,
  RoleConflictCard,
  TechAuthForm,
  getCurrentTechnicianAuthState,
} from "@/features/auth";
import {
  getSafeNextPath,
  resolveSafePostAuthPath,
} from "@/features/auth/action-helpers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دخول بوابة الصنايعية",
  description: "سجل دخولك أو أنشئ حساب صنايعي جديد في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
    verified?: string;
    tab?: string;
    method?: string;
  }>;
}

export default async function TechnicianLoginPage({
  searchParams,
}: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const initialMode = params.tab === "signup" ? "signup" : "login";
  const initialMethod = params.method === "email" ? "email" : undefined;
  const initialVerified = params.verified === "1";

  const {
    hasSession,
    email,
    emailVerified,
    blockedRole,
    verificationFailed,
    technician,
    lookupError,
  } = await getCurrentTechnicianAuthState();

  if (blockedRole) {
    return <RoleConflictCard blockedRole={blockedRole} email={email} />;
  }

  if (verificationFailed || lookupError) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 my-auto">
        <Card className="border-danger/30 p-6 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر التحقق من صلاحية الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            حدث خطأ مؤقت أثناء التحقق من الحساب. يرجى إعادة المحاولة أو تسجيل
            الخروج لاستخدام حساب آخر.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href={
                params.next
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : "/login"
              }
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              إعادة المحاولة
            </Link>
            <form action="/auth/signout" method="post">
              <Button
                type="submit"
                variant="secondary"
                icon={<LogOut className="size-4" />}
                className="w-full"
              >
                تسجيل الخروج
              </Button>
            </form>
          </div>
        </Card>
      </div>
    );
  }

  if (hasSession && emailVerified) {
    if (technician) {
      redirect(resolveSafePostAuthPath(params.next, "/dashboard"));
    }
    redirect("/onboarding");
  }

  const initialError =
    params.error || (hasSession && !emailVerified ? "unconfirmed" : undefined);
  const initialPendingEmail =
    hasSession && !emailVerified && email ? email : undefined;

  return (
    <div className="mx-auto w-full max-w-md lg:max-w-5xl px-4 py-8 my-auto">
      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
        <div className="lg:col-span-5">
          <Suspense fallback={<Skeleton className="h-[460px] w-full" />}>
            <TechAuthForm
              nextPath={nextPath}
              initialError={initialError}
              initialPendingEmail={initialPendingEmail}
              initialVerified={initialVerified}
              initialMode={initialMode}
              initialMethod={initialMethod}
            />
          </Suspense>
        </div>

        <div className="lg:col-span-7">
          <AuthBenefitsPanel />
        </div>
      </div>
    </div>
  );
}
