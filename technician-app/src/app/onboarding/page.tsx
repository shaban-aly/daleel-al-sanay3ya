import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui";
import { getPublicAppSettings } from "@/lib/settings";
import {
  RoleConflictCard,
  requireUnboardedTechnician,
} from "@/features/auth";
import {
  getOnboardingFormOptions,
  OnboardingForm,
} from "@/features/onboarding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إكمال بيانات الصنايعي",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const guard = await requireUnboardedTechnician();

  if (!guard.ok) {
    if (guard.status === "role_conflict") {
      return (
        <RoleConflictCard
          blockedRole={guard.blockedRole}
          email={guard.email}
        />
      );
    }

    return (
      <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
        <Card className="border-danger/30 p-6 text-center space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="size-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            تعذر التحقق من صلاحية الحساب
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            يرجى إعادة المحاولة بعد لحظات.
          </p>
        </Card>
      </div>
    );
  }

  const [options, publicSettings] = await Promise.all([
    getOnboardingFormOptions(guard.supabase),
    getPublicAppSettings(),
  ]);
  const metadataName =
    typeof guard.user.user_metadata?.full_name === "string"
      ? guard.user.user_metadata.full_name
      : "";

  return (
    <div className="mx-auto w-full max-w-lg lg:max-w-5xl px-4 py-6 sm:py-10 space-y-6">
      <div className="space-y-1.5 text-start">
        <h1 className="text-xl sm:text-2xl font-bold leading-snug text-foreground text-balance">
          إكمال بيانات الصنايعي
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          أدخل بياناتك بدقة وارفع صورة وجه البطاقة لإرسال ملفك للمراجعة مجاناً،
          وبعد اعتماد الحساب يمكنك اختيار الباقة المناسبة وتفعيل اشتراكك للظهور في الدليل.
        </p>
      </div>

      <OnboardingForm
        categories={options.categories}
        areas={options.areas}
        defaultName={metadataName}
        adminWhatsapp={publicSettings.adminWhatsapp}
      />
    </div>
  );
}
