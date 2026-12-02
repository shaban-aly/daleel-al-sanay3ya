import * as React from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  fetchAdminClientUsers,
  fetchPendingAuthAccounts,
} from "@/features/users/queries";
import { UsersManager } from "@/features/users/components";

export const metadata = {
  title: "إدارة العملاء — لوحة الإدارة",
  description: "مراجعة حسابات العملاء المسجلين وإدارة الحظر وتطهير الحسابات",
};

interface UsersPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function pickSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * صفحة إدارة العملاء (Thin Page - Server Component)
 */
export default async function UsersPage(props: UsersPageProps) {
  await connection();
  const params = await props.searchParams;

  const status = pickSingleParam(params.status);
  const provider = pickSingleParam(params.provider);
  const authType = pickSingleParam(params.type);
  const authStatus = pickSingleParam(params.auth_status);
  const q = pickSingleParam(params.q);
  const page = Number(pickSingleParam(params.page)) || 1;
  const modal = pickSingleParam(params.modal);
  const id = pickSingleParam(params.id);

  const [data, pendingAuthData] = await Promise.all([
    fetchAdminClientUsers({
      status,
      provider,
      q,
      page,
      pinnedId: modal === "view" ? id : undefined,
    }),
    status === "auth_pending"
      ? fetchPendingAuthAccounts({
          type: authType,
          authStatus,
          q,
          page,
        })
      : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">
            إدارة العملاء
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            متابعة حسابات العملاء المسجلين وحالة الإكمال وإدارة الحظر والتطهير
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-muted-foreground">
            جاري تحميل قائمة العملاء...
          </div>
        }
      >
        <UsersManager
          initialData={data}
          initialPendingAuthData={pendingAuthData}
          initialStatus={status}
          initialProvider={provider}
          initialAuthType={authType}
          initialAuthStatus={authStatus}
          initialQuery={q}
          initialPage={page}
          initialModal={modal}
          initialModalId={id}
        />
      </Suspense>
    </div>
  );
}
