import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { ClientSignOutButton, CompleteProfileForm } from "@/features/client-auth";
import { getCurrentClientProfile } from "@/features/client-auth/queries";
import { getSafeNextPath } from "@/features/client-auth/sync-profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إكمال بيانات الحساب",
  description: "تأكيد الاسم وإضافة رقم الهاتف الاختياري لحساب العميل.",
  robots: { index: false, follow: false },
};

interface CompleteProfilePageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function CompleteProfilePage({
  searchParams,
}: CompleteProfilePageProps) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
  const { user, profile } = await getCurrentClientProfile();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }

  if (profile?.is_banned || profile?.is_deleted) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            الحساب مقيد من قِبل الإدارة
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {profile.banned_reason ||
              "تم تقييد هذا الحساب ولا يمكن إكمال بياناته أو إضافة تقييمات."}
          </p>
          <ClientSignOutButton fullWidth showIcon={false} />
        </div>
      </div>
    );
  }

  if (profile?.profile_completed) {
    redirect(safeNext);
  }

  const fallbackName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "") ||
    (typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name
      : "") ||
    user.email?.split("@")[0] ||
    "عميل الدليل";

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <CompleteProfileForm
        initialName={fallbackName}
        initialPhone={profile?.phone}
        email={profile?.email || user.email || ""}
        nextPath={safeNext}
      />
    </div>
  );
}
