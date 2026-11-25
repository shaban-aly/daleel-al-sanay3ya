import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور",
  description: "طلب رابط إعادة تعيين كلمة المرور لحساب العميل في دليل الصنايعية.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const { user, profile } = await getCurrentClientProfile();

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
