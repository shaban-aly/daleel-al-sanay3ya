"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
import { UsersToolbar } from "./UsersToolbar";
import { UsersTable } from "./UsersTable";
import { UserDetailsModal } from "./UserDetailsModal";
import {
  banClientUserAction,
  unbanClientUserAction,
} from "../actions";
import { softPurgeClientUserAction } from "../purge-actions";
import type {
  AdminClientUser,
  ClientProviderFilter,
  ClientUserFilter,
  FetchAdminClientUsersResult,
} from "../types";

const VALID_STATUSES: ReadonlyArray<ClientUserFilter> = [
  "all",
  "active",
  "banned",
  "incomplete",
  "deleted",
];
const VALID_PROVIDERS: ReadonlyArray<ClientProviderFilter> = [
  "all",
  "email",
  "google",
];

export interface UsersManagerProps {
  initialData: FetchAdminClientUsersResult;
}

export const UsersManager: React.FC<UsersManagerProps> = ({ initialData }) => {
  const router = useRouter();
  const { getParam, setParam, setParams, openModal, closeModal, activeModal, activeId } =
    useUrlState();

  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<AdminClientUser>>
  >({});

  const rawStatus = getParam("status") as ClientUserFilter;
  const activeStatus: ClientUserFilter = VALID_STATUSES.includes(rawStatus)
    ? rawStatus
    : "all";

  const rawProvider = getParam("provider") as ClientProviderFilter;
  const activeProvider: ClientProviderFilter = VALID_PROVIDERS.includes(
    rawProvider
  )
    ? rawProvider
    : "all";

  const urlQ = getParam("q");
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;
  const [isProcessing, setIsProcessing] = React.useState(false);
  const currentModalKey = `${activeModal}:${activeId}`;
  const [modalErrorState, setModalErrorState] = React.useState<{
    key: string;
    message: string;
  } | null>(null);
  const modalError =
    modalErrorState && modalErrorState.key === currentModalKey
      ? modalErrorState.message
      : null;
  const setModalError = React.useCallback(
    (message: string | null) => {
      setModalErrorState(message ? { key: currentModalKey, message } : null);
    },
    [currentModalKey]
  );
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (draftQuery === null) return;
    const timer = setTimeout(() => {
      const trimmed = draftQuery.trim() || null;
      if (trimmed !== (urlQ || null)) {
        setParams({ q: trimmed, page: null });
      }
      setDraftQuery(null);
    }, 300);
    return () => clearTimeout(timer);
  }, [draftQuery, urlQ, setParams]);

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const users = React.useMemo(
    () =>
      initialData.users.map((item) =>
        overrides[item.user_id]
          ? { ...item, ...overrides[item.user_id] }
          : item
      ),
    [initialData.users, overrides]
  );

  const selectedUser = React.useMemo<AdminClientUser | null>(() => {
    if (activeModal === "view" && activeId) {
      return users.find((u) => u.user_id === activeId) ?? null;
    }
    return null;
  }, [activeModal, activeId, users]);

  const totalPages = Math.ceil(initialData.totalFiltered / initialData.pageSize);

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const handleBan = async (userId: string, reason: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await banClientUserAction({ userId, reason });
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم حظر العميل وإخفاء تقييماته من الدليل العام.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError((!res.success ? res.error : undefined) || "تعذر حظر العميل");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حظر العميل");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnban = async (userId: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await unbanClientUserAction(userId);
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم فك حظر العميل بنجاح.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError((!res.success ? res.error : undefined) || "تعذر فك حظر العميل");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء فك الحظر");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSoftPurge = async (userId: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await softPurgeClientUserAction(userId);
      if (res.success && res.data) {
        const updated = res.data;
        setOverrides((prev) => ({
          ...prev,
          [userId]: { ...prev[userId], ...updated },
        }));
        setFeedback({
          type: "success",
          message: "تم حذف وتطهير حساب العميل وحذف تقييماته نهائياً.",
        });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError((!res.success ? res.error : undefined) || "تعذر حذف وتطهير الحساب");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء تطهير الحساب");
    } finally {
      setIsProcessing(false);
    }
  };

  const modalKey = `${selectedUser?.user_id ?? "empty"}-${
    activeModal === "view" ? "open" : "closed"
  }-${selectedUser?.is_banned ? "b" : "a"}-${selectedUser?.is_deleted ? "d" : "k"}`;

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="alert"
          aria-live="polite"
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 border ${
            feedback.type === "success"
              ? "bg-action/15 border-action text-foreground"
              : "bg-danger/15 border-danger text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <Check className="size-5 text-action shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-5 text-danger shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs hover:opacity-75 cursor-pointer underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
          >
            إغلاق
          </button>
        </div>
      )}

      <UsersToolbar
        activeStatus={activeStatus}
        onStatusChange={(status) =>
          setParams({ status: status === "all" ? null : status, page: null })
        }
        stats={initialData.stats}
        providerFilter={activeProvider}
        onProviderChange={(provider) =>
          setParams({
            provider: provider === "all" ? null : provider,
            page: null,
          })
        }
        searchQuery={searchQuery}
        onSearchChange={setDraftQuery}
      />

      <UsersTable
        users={users}
        onViewUser={(user) => {
          setModalError(null);
          openModal("view", user.user_id);
        }}
      />

      <Pagination
        currentPage={initialData.currentPage}
        totalPages={totalPages}
        totalItems={initialData.totalFiltered}
        pageSize={initialData.pageSize}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      <UserDetailsModal
        key={modalKey}
        isOpen={activeModal === "view" && Boolean(selectedUser)}
        onClose={handleCloseModal}
        user={selectedUser}
        onBan={handleBan}
        onUnban={handleUnban}
        onSoftPurge={handleSoftPurge}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
