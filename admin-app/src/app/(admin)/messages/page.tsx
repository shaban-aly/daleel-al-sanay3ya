import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchContactMessages } from "@/features/messages/queries";
import { MessagesManager } from "@/features/messages/components";

export const metadata = {
  title: "رسائل التواصل — لوحة الإدارة",
  description: "صندوق رسائل واستفسارات العملاء والزوار الواردة من الدليل العام",
};

interface MessagesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * صفحة صندوق رسائل التواصل (Thin Page - Server Component)
 */
export default async function MessagesPage(props: MessagesPageProps) {
  await connection();
  await props.searchParams;

  const messages = await fetchContactMessages();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            رسائل التواصل
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            مراجعة استفسارات وشكاوى واقتراحات الزوار والرد عليها عبر الهاتف أو الواتساب
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل الرسائل...
          </div>
        }
      >
        <MessagesManager initialMessages={messages} />
      </Suspense>
    </div>
  );
}
