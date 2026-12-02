"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pagination } from "@/components/ui";
import { confirmPendingAuthEmailAction } from "../actions";
import type {
  FetchPendingAuthAccountsResult,
  PendingAuthAccount,
  PendingAuthStatusFilter,
  PendingAuthTypeFilter,
} from "../types";
import { PendingAuthUsersTable } from "./PendingAuthUsersTable";

const TYPE_FILTERS: { id: PendingAuthTypeFilter; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "technician", label: "صنايعي" },
  { id: "client", label: "عميل" },
  { id: "unknown", label: "غير مصنف" },
];

const AUTH_STATUS_FILTERS: { id: PendingAuthStatusFilter; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "unconfirmed", label: "بانتظار تأكيد البريد" },
  { id: "confirmed_incomplete", label: "مفعّل — لم يُنشأ ملفه" },
];

export interface PendingAuthUsersPanelProps {
  data: FetchPendingAuthAccountsResult;
  activeType: PendingAuthTypeFilter;
  activeAuthStatus: PendingAuthStatusFilter;
  onTypeChange: (type: PendingAuthTypeFilter) => void;
  onAuthStatusChange: (status: PendingAuthStatusFilter) => void;
  onPageChange: (page: number) => void;
  onFeedback: (feedback: { type: "success" | "error"; message: string }) => void;
}

export const PendingAuthUsersPanel: React.FC<PendingAuthUsersPanelProps> = ({
  data,
  activeType,
  activeAuthStatus,
  onTypeChange,
  onAuthStatusChange,
  onPageChange,
  onFeedback,
}) => {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = React.useState<string | null>(null);
  const [copiedEmailId, setCopiedEmailId] = React.useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = React.useState<string | null>(
    null
  );
  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<PendingAuthAccount>>
  >({});
  const [prevData, setPrevData] = React.useState(data);

  if (data !== prevData) {
    setPrevData(data);
    setOverrides({});
  }

  const accounts = React.useMemo(
    () =>
      data.accounts.map((item) =>
        overrides[item.user_id] ? { ...item, ...overrides[item.user_id] } : item
      ),
    [data.accounts, overrides]
  );

  const handleConfirmEmail = async (account: PendingAuthAccount) => {
    setConfirmingId(account.user_id);
    try {
      const res = await confirmPendingAuthEmailAction(account.user_id);
      if (res.success && res.data) {
        setOverrides((prev) => ({
          ...prev,
          [account.user_id]: {
            email_confirmed: true,
            email_confirmed_at: res.data!.email_confirmed_at,
          },
        }));
        onFeedback({
          type: "success",
          message: `تم تأكيد البريد الإلكتروني (${account.email}) يدوياً بنجاح.`,
        });
        router.refresh();
      } else {
        onFeedback({
          type: "error",
          message:
            (!res.success ? res.error : undefined) ||
            "تعذر تأكيد البريد الإلكتروني",
        });
      }
    } catch {
      onFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع أثناء تأكيد البريد الإلكتروني",
      });
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCopyEmail = async (account: PendingAuthAccount) => {
    try {
      await navigator.clipboard.writeText(account.email);
      setCopiedEmailId(account.user_id);
      setTimeout(() => {
        setCopiedEmailId((prev) => (prev === account.user_id ? null : prev));
      }, 2000);
    } catch {
      onFeedback({ type: "error", message: "تعذر نسخ البريد الإلكتروني" });
    }
  };

  const handleCopyMessage = async (
    account: PendingAuthAccount,
    message: string
  ) => {
    try {
      await navigator.clipboard.writeText(message);
      setCopiedMessageId(account.user_id);
      setTimeout(() => {
        setCopiedMessageId((prev) => (prev === account.user_id ? null : prev));
      }, 2000);
    } catch {
      onFeedback({ type: "error", message: "تعذر نسخ نص الرسالة" });
    }
  };

  const totalPages = Math.ceil(data.totalFiltered / data.pageSize);

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-xl p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground me-1">
            البوابة:
          </span>
          {TYPE_FILTERS.map((item) => {
            const isActive = activeType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTypeChange(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer min-h-9 ${
                  isActive
                    ? "bg-accent text-on-accent"
                    : "bg-elevated text-foreground border border-border hover:bg-background"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground me-1">
            حالة التأكيد:
          </span>
          {AUTH_STATUS_FILTERS.map((item) => {
            const isActive = activeAuthStatus === item.id;
            const badgeCount =
              item.id === "unconfirmed"
                ? data.stats.unconfirmed
                : item.id === "confirmed_incomplete"
                  ? data.stats.confirmedIncomplete
                  : data.stats.total;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onAuthStatusChange(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer min-h-9 ${
                  isActive
                    ? "bg-accent text-on-accent"
                    : "bg-elevated text-foreground border border-border hover:bg-background"
                }`}
              >
                <span>{item.label}</span>
                <span
                  dir="ltr"
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-card text-foreground border border-border"
                  }`}
                >
                  {badgeCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <PendingAuthUsersTable
        accounts={accounts}
        confirmingId={confirmingId}
        copiedEmailId={copiedEmailId}
        copiedMessageId={copiedMessageId}
        onConfirmEmail={handleConfirmEmail}
        onCopyEmail={handleCopyEmail}
        onCopyMessage={handleCopyMessage}
      />

      {data.totalFiltered > data.pageSize && (
        <Pagination
          currentPage={data.currentPage}
          totalPages={totalPages}
          totalItems={data.totalFiltered}
          pageSize={data.pageSize}
          onPageChange={onPageChange}
          showFirstLast={true}
        />
      )}
    </div>
  );
};
