import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, LogOut } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { RoleConflictCard, getCurrentTechnicianAuthState } from "@/features/auth";

export const dynamic = "force-dynamic";

export default async function TechnicianPortalHomePage() {
  const {
    hasSession,
    email,
    emailVerified,
    blockedRole,
    verificationFailed,
    technician,
    lookupError,
  } = await getCurrentTechnicianAuthState();

  if (!hasSession) {
    redirect("/login");
  }

  if (blockedRole) {
    return <RoleConflictCard blockedRole={blockedRole} email={email} />;
  }

  if (verificationFailed || lookupError) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <Card className="border-danger/30 p-6 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر التحقق من صلاحية الحساب
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            حدث خطأ مؤقت أثناء قراءة بيانات الحساب. يرجى إعادة المحاولة أو تسجيل
            الخروج.
          </p>
          <div className="space-y-2.5">
            <Link
              href="/"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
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

  if (!emailVerified) {
    redirect("/login?error=unconfirmed");
  }

  if (technician) {
    redirect("/dashboard");
  }

  redirect("/onboarding");
}
