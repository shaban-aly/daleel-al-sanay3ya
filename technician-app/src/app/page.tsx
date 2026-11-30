import { Suspense } from "react";
import type { Metadata } from "next";
import { getClientAppUrl } from "@/lib/constants";
import {
  LandingBenefitsAndPrivacy,
  LandingFaqAndCta,
  LandingHero,
  LandingHowItWorks,
  LandingPlansSection,
  LandingSessionRedirect,
  getPublicSubscriptionPlans,
  type PublicSubscriptionPlan,
} from "@/features/landing";

export const revalidate = 3600;

const PAGE_TITLE =
  "انضم لدليل الصنايعية في السويس — عمولة 0% وتسجيل مجاني";
const PAGE_DESCRIPTION =
  "سجّل حسابك كصنايعي أو فني في السويس مجاناً، وبعد اعتماد البطاقة اختر باقة الاشتراك للظهور في الدليل واستقبال المكالمات والواتساب مباشرة بعمولة 0%.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    url: "/",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

export default async function TechnicianLandingPage() {
  let plans: PublicSubscriptionPlan[] = [];
  try {
    plans = await getPublicSubscriptionPlans();
  } catch {
    plans = [];
  }

  const clientAppUrl = getClientAppUrl();

  return (
    <>
      <Suspense fallback={null}>
        <LandingSessionRedirect />
      </Suspense>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-12 sm:pb-16 space-y-12 sm:space-y-16">
        <LandingHero clientAppUrl={clientAppUrl} />
        <LandingBenefitsAndPrivacy />
        <LandingHowItWorks />
        <LandingPlansSection plans={plans} />
      </div>

      <LandingFaqAndCta />
    </>
  );
}
