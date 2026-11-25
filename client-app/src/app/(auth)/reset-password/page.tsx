import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تعيين كلمة مرور جديدة",
  description: "تحديث كلمة المرور الخاصة بحسابك في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const { user, profile } = await getCurrentClientProfile();

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <ResetPasswordForm
        hasSession={Boolean(user) && !profile?.is_banned && !profile?.is_deleted}
      />
    </div>
  );
}
