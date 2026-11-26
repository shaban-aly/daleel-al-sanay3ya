import { Suspense } from "react";
import type { Metadata } from "next";
import {
  getRequestFormOptions,
  RequestDirectContactCard,
  RequestTechnicianForm,
} from "@/features/requests";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `اطلب فني عبر المنصة | ${APP_NAME}`,
  description:
    "سجّل طلبك السريع أو تواصل مع فريق دليل الصنايعية بالسويس عبر واتساب والهاتف لمساعدتك في الوصول إلى فني متاح في منطقتك بدون وسيط أو عمولة.",
  alternates: { canonical: "/request-technician" },
  openGraph: {
    title: `اطلب فني عبر المنصة | ${APP_NAME}`,
    description:
      "سجّل طلبك السريع أو تواصل مع فريق دليل الصنايعية بالسويس لمساعدتك في الوصول إلى فني متاح في منطقتك.",
    url: "/request-technician",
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
  const { categories, areas } = await getRequestFormOptions();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-10 space-y-6">
      <RequestDirectContactCard />
      <Suspense fallback={<RequestFormFallback />}>
        <RequestTechnicianForm categories={categories} areas={areas} />
      </Suspense>
    </div>
  );
}
