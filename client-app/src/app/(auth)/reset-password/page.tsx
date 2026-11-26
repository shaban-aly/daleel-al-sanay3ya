import type { Metadata } from "next";
import {
  ResetPasswordForm,
  getBlockedRoleErrorMessage,
  type ResetPasswordSessionStatus,
} from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تعيين كلمة مرور جديدة",
  description: "تحديث كلمة المرور الخاصة بحسابك في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const {
    user,
    profile,
    blockedRole,
    roleVerificationFailed,
    profileSyncError,
    isEmailUnconfirmed,
  } = await getCurrentClientProfile();

  let sessionStatus: ResetPasswordSessionStatus = "expired";
  let blockedReason: string | null = null;

  if (blockedRole) {
    sessionStatus = "wrong_role";
    blockedReason = getBlockedRoleErrorMessage(blockedRole);
  } else if (roleVerificationFailed || profileSyncError) {
    sessionStatus = "verification_failed";
  } else if (isEmailUnconfirmed) {
    sessionStatus = "unconfirmed";
  } else if (user) {
    if (profile?.is_deleted) {
      sessionStatus = "deleted";
      blockedReason = profile.banned_reason;
    } else if (profile?.is_banned) {
      sessionStatus = "banned";
      blockedReason = profile.banned_reason;
    } else {
      sessionStatus = "valid";
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <ResetPasswordForm
        sessionStatus={sessionStatus}
        blockedReason={blockedReason}
      />
    </div>
  );
}
