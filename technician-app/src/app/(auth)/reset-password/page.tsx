import type { Metadata } from "next";
import {
  ResetPasswordForm,
  RoleConflictCard,
  getBlockedRoleErrorMessage,
  getCurrentTechnicianAuthState,
  type ResetPasswordSessionStatus,
} from "@/features/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تعيين كلمة مرور جديدة",
  description: "تحديث كلمة المرور الخاصة بحسابك في بوابة الصنايعية.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const {
    hasSession,
    email,
    emailVerified,
    blockedRole,
    verificationFailed,
    lookupError,
  } = await getCurrentTechnicianAuthState();

  if (blockedRole) {
    return <RoleConflictCard blockedRole={blockedRole} email={email} />;
  }

  let sessionStatus: ResetPasswordSessionStatus = "expired";
  let blockedReason: string | null = null;

  if (blockedRole) {
    sessionStatus = "wrong_role";
    blockedReason = getBlockedRoleErrorMessage(blockedRole);
  } else if (verificationFailed || lookupError) {
    sessionStatus = "verification_failed";
  } else if (hasSession && !emailVerified) {
    sessionStatus = "unconfirmed";
  } else if (hasSession && emailVerified) {
    sessionStatus = "valid";
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12 my-auto">
      <ResetPasswordForm
        sessionStatus={sessionStatus}
        blockedReason={blockedReason}
      />
    </div>
  );
}
