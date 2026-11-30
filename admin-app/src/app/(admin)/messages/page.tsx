import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { fetchContactMessages } from "@/features/messages/queries";
import { MessagesManager } from "@/features/messages/components";
import type { MessageTabType } from "@/features/messages/types";

export const metadata = {
  title: "رسائل التواصل — لوحة الإدارة",
  description: "صندوق رسائل واستفسارات العملاء والزوار الواردة من الدليل العام",
};

interface MessagesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const VALID_TABS: ReadonlyArray<MessageTabType> = [
  "all",
  "new",
  "read",
  "replied",
  "archived",
];

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة صندوق رسائل التواصل (Thin Page - Server Component)
 */
export default async function MessagesPage(props: MessagesPageProps) {
  await connection();
  const params = await props.searchParams;

  const messages = await fetchContactMessages();

  const rawTab = pickSingleParam(params.tab) as MessageTabType | undefined;
  const initialTab: MessageTabType =
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : "all";
  const initialQuery = pickSingleParam(params.q) ?? "";
  const initialModal = pickSingleParam(params.modal) ?? null;
  const initialModalId = pickSingleParam(params.id) ?? null;
  const parsedPage = Number(pickSingleParam(params.page));
  const initialPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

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
        <MessagesManager
          initialMessages={messages}
          initialTab={initialTab}
          initialQuery={initialQuery}
          initialModal={initialModal}
          initialModalId={initialModalId}
          initialPage={initialPage}
        />
      </Suspense>
    </div>
  );
}
