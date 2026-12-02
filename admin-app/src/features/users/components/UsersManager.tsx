"use client";

import * as React from "react";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useModalError, useUrlState } from "@/lib/hooks";
import { UsersToolbar } from "./UsersToolbar";
import { UsersTable } from "./UsersTable";
import { UserDetailsModal } from "./UserDetailsModal";
import { PendingAuthUsersPanel } from "./PendingAuthUsersPanel";
import { useClientUserActions } from "./useClientUserActions";
import type {
  AdminClientUser,
  ClientProviderFilter,
  ClientUserFilter,
  FetchAdminClientUsersResult,
  FetchPendingAuthAccountsResult,
  PendingAuthStatusFilter,
  PendingAuthTypeFilter,
} from "../types";

const VALID_STATUSES: ReadonlyArray<ClientUserFilter> = [
  "all",
  "active",
  "banned",
  "incomplete",
  "deleted",
  "auth_pending",
];
const VALID_PROVIDERS: ReadonlyArray<ClientProviderFilter> = [
  "all",
  "email",
  "google",
];
const VALID_AUTH_TYPES: ReadonlyArray<PendingAuthTypeFilter> = [
  "all",
  "technician",
  "client",
  "unknown",
];
const VALID_AUTH_STATUSES: ReadonlyArray<PendingAuthStatusFilter> = [
  "all",
  "unconfirmed",
  "confirmed_incomplete",
];
const emptySubscribe = () => () => {};
const EMPTY_PENDING_DATA: FetchPendingAuthAccountsResult = {
  accounts: [],
  stats: { total: 0, unconfirmed: 0, confirmedIncomplete: 0 },
  totalFiltered: 0,
  currentPage: 1,
  pageSize: 15,
};

export interface UsersManagerProps {
  initialData: FetchAdminClientUsersResult;
  initialPendingAuthData?: FetchPendingAuthAccountsResult | null;
  initialStatus?: string;
  initialProvider?: string;
  initialAuthType?: string;
  initialAuthStatus?: string;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string;
  initialModalId?: string;
}

export const UsersManager: React.FC<UsersManagerProps> = ({
  initialData,
  initialPendingAuthData,
  initialStatus,
  initialProvider,
  initialAuthType,
  initialAuthStatus,
  initialQuery,
  initialModal,
  initialModalId,
}) => {
  const {
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal: urlModal,
    activeId: urlId,
  } = useUrlState();

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawStatus = (
    isHydrated ? getParam("status") : (initialStatus ?? getParam("status"))
  ) as ClientUserFilter;
  const activeStatus: ClientUserFilter = VALID_STATUSES.includes(rawStatus)
    ? rawStatus
    : "all";

  const rawProvider = (
    isHydrated
      ? getParam("provider")
      : (initialProvider ?? getParam("provider"))
  ) as ClientProviderFilter;
  const activeProvider: ClientProviderFilter = VALID_PROVIDERS.includes(
    rawProvider
  )
    ? rawProvider
    : "all";

  const rawAuthType = (
    isHydrated ? getParam("type") : (initialAuthType ?? getParam("type"))
  ) as PendingAuthTypeFilter;
  const activeAuthType: PendingAuthTypeFilter = VALID_AUTH_TYPES.includes(
    rawAuthType
  )
    ? rawAuthType
    : "all";

  const rawAuthStatus = (
    isHydrated
      ? getParam("auth_status")
      : (initialAuthStatus ?? getParam("auth_status"))
  ) as PendingAuthStatusFilter;
  const activeAuthStatus: PendingAuthStatusFilter = VALID_AUTH_STATUSES.includes(
    rawAuthStatus
  )
    ? rawAuthStatus
    : "all";

  const urlQ = isHydrated ? getParam("q") : (initialQuery ?? getParam("q"));
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;

  const activeModal = isHydrated ? urlModal : (initialModal ?? urlModal);
  const activeId = isHydrated ? urlId : (initialModalId ?? urlId);
  const { modalError, setModalError } = useModalError(activeModal, activeId);

  const {
    overrides,
    isProcessing,
    feedback,
    setFeedback,
    handleCloseModal,
    handleBan,
    handleUnban,
    handleSoftPurge,
  } = useClientUserActions({ initialData, setModalError, closeModal });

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
          setParams({
            status: status === "all" ? null : status,
            provider: status === "auth_pending" ? null : undefined,
            type: status === "auth_pending" ? undefined : null,
            auth_status: status === "auth_pending" ? undefined : null,
            page: null,
          })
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

      {activeStatus === "auth_pending" ? (
        <PendingAuthUsersPanel
          data={initialPendingAuthData ?? EMPTY_PENDING_DATA}
          activeType={activeAuthType}
          activeAuthStatus={activeAuthStatus}
          onTypeChange={(type) =>
            setParams({ type: type === "all" ? null : type, page: null })
          }
          onAuthStatusChange={(authStatus) =>
            setParams({
              auth_status: authStatus === "all" ? null : authStatus,
              page: null,
            })
          }
          onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
          onFeedback={setFeedback}
        />
      ) : (
        <>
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
        </>
      )}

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
