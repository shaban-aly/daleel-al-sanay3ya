import { Suspense } from "react";
import type { Metadata } from "next";
import {
  getRequestFormOptions,
  RequestDirectContactCard,
  RequestTechnicianForm,
} from "@/features/requests";
import { APP_NAME } from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";

const REQUEST_PAGE_TITLE = `اطلب فني عبر المنصة | ${APP_NAME}`;
const REQUEST_PAGE_DESCRIPTION =
  "سجّل طلبك السريع أو تواصل مع فريق دليل الصنايعية بالسويس عبر واتساب والهاتف لمساعدتك في الوصول إلى فني متاح في منطقتك بدون وسيط أو عمولة.";

export const metadata: Metadata = {
  title: REQUEST_PAGE_TITLE,
  description: REQUEST_PAGE_DESCRIPTION,
  alternates: { canonical: "/request-technician" },
  openGraph: {
    title: REQUEST_PAGE_TITLE,
    description:
      "سجّل طلبك السريع أو تواصل مع فريق دليل الصنايعية بالسويس لمساعدتك في الوصول إلى فني متاح في منطقتك.",
    url: "/request-technician",
  },
  twitter: {
    card: "summary_large_image",
    title: REQUEST_PAGE_TITLE,
    description: REQUEST_PAGE_DESCRIPTION,
  },
};

function RequestFormFallback() {
  return (
    <div
      aria-hidden="true"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-4"
    >
      <div className="h-6 w-40 rounded-lg bg-elevated animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-12 rounded-xl bg-elevated animate-pulse" />
        <div className="h-12 rounded-xl bg-elevated animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-12 rounded-xl bg-elevated animate-pulse" />
        <div className="h-12 rounded-xl bg-elevated animate-pulse" />
      </div>
      <div className="h-24 rounded-xl bg-elevated animate-pulse" />
      <div className="h-12 rounded-xl bg-elevated animate-pulse" />
    </div>
  );
}

export default async function RequestTechnicianPage() {
  const [{ categories, areas }, publicSettings] = await Promise.all([
    getRequestFormOptions(),
    getPublicAppSettings(),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10 space-y-6">
      <RequestDirectContactCard />
      <Suspense fallback={<RequestFormFallback />}>
        <RequestTechnicianForm
          categories={categories}
          areas={areas}
          adminWhatsapp={publicSettings.admin_whatsapp}
        />
      </Suspense>
    </div>
  );
}
