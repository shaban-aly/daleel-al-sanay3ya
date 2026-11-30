"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useModalError, useUrlState } from "@/lib/hooks";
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

const VALID_STATUSES: ReadonlyArray<ClientUserFilter> = ["all", "active", "banned", "incomplete", "deleted"];
const VALID_PROVIDERS: ReadonlyArray<ClientProviderFilter> = ["all", "email", "google"];
const emptySubscribe = () => () => {};

export interface UsersManagerProps {
  initialData: FetchAdminClientUsersResult;
  initialStatus?: string;
  initialProvider?: string;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string;
  initialModalId?: string;
}

export const UsersManager: React.FC<UsersManagerProps> = ({
  initialData,
  initialStatus,
  initialProvider,
  initialQuery,
  initialModal,
  initialModalId,
}) => {
  const router = useRouter();
  const { getParam, setParam, setParams, openModal, closeModal, activeModal: urlModal, activeId: urlId } =
    useUrlState();

  const isHydrated = React.useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [overrides, setOverrides] = React.useState<Record<string, Partial<AdminClientUser>>>({});
  const [prevInitialData, setPrevInitialData] = React.useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setOverrides({});
  }

  const rawStatus = (isHydrated ? getParam("status") : (initialStatus ?? getParam("status"))) as ClientUserFilter;
  const activeStatus: ClientUserFilter = VALID_STATUSES.includes(rawStatus) ? rawStatus : "all";

  const rawProvider = (isHydrated ? getParam("provider") : (initialProvider ?? getParam("provider"))) as ClientProviderFilter;
  const activeProvider: ClientProviderFilter = VALID_PROVIDERS.includes(rawProvider) ? rawProvider : "all";

  const urlQ = isHydrated ? getParam("q") : (initialQuery ?? getParam("q"));
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;
  const [isProcessing, setIsProcessing] = React.useState(false);

  const activeModal = isHydrated ? urlModal : (initialModal ?? urlModal);
  const activeId = isHydrated ? urlId : (initialModalId ?? urlId);
  const { modalError, setModalError } = useModalError(activeModal, activeId);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; message: string } | null>(null);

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
    if (activeModal !== "view" || !activeId) return null;
    const fromPage = users.find((u) => u.user_id === activeId);
    if (fromPage) return fromPage;
    const pinned = initialData.pinnedUser;
    if (pinned && pinned.user_id === activeId) {
      return overrides[pinned.user_id]
        ? { ...pinned, ...overrides[pinned.user_id] }
        : pinned;
    }
    return null;
  }, [activeModal, activeId, users, initialData.pinnedUser, overrides]);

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
          role={feedback.type === "error" ? "alert" : "status"}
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
