"use client";

import * as React from "react";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useModalError, useUrlState } from "@/lib/hooks";
import { normalizeDigits } from "@/lib/utils";
import { SubscriptionsTable } from "./SubscriptionsTable";
import { SubscriptionsToolbar } from "./SubscriptionsToolbar";
import { ReceiptModal } from "./ReceiptModal";
import { useSubscriptionActions } from "./useSubscriptionActions";
import type { SubscriptionRequestItem, SubscriptionTabType } from "../types";

const PAGE_SIZE = 15;
const emptySubscribe = () => () => {};
const VALID_TABS: ReadonlyArray<SubscriptionTabType> = [
  "all",
  "pending",
  "approved",
  "rejected",
];

export interface SubscriptionsManagerProps {
  initialRequests: SubscriptionRequestItem[];
  initialTab?: SubscriptionTabType;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string | null;
  initialModalId?: string | null;
}

export const SubscriptionsManager: React.FC<SubscriptionsManagerProps> = ({
  initialRequests,
  initialTab = "all",
  initialQuery = "",
  initialPage = 1,
  initialModal = null,
  initialModalId = null,
}) => {
  const {
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal,
    activeId,
  } = useUrlState();

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [requests, setRequests] =
    React.useState<SubscriptionRequestItem[]>(initialRequests);

  const rawTab = (isHydrated ? getParam("tab") || "all" : initialTab) as SubscriptionTabType;
  const activeTab: SubscriptionTabType = VALID_TABS.includes(rawTab)
    ? rawTab
    : "all";

  const urlQ = isHydrated ? getParam("q") : initialQuery;
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;

  const rawModal = isHydrated ? activeModal : initialModal;
  const rawModalId = isHydrated ? activeId : initialModalId;
  const { modalError, setModalError } = useModalError(rawModal, rawModalId);

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const { isProcessing, feedback, setFeedback, handleApprove, handleReject } =
    useSubscriptionActions({
      setRequests,
      setModalError,
      handleCloseModal,
    });

  const selectedRequest = React.useMemo<SubscriptionRequestItem | null>(() => {
    if (rawModal === "receipt" && rawModalId) {
      return requests.find((r) => r.id === rawModalId) || null;
    }
    return null;
  }, [rawModal, rawModalId, requests]);

  const [prevInitialRequests, setPrevInitialRequests] = React.useState(initialRequests);
  if (initialRequests !== prevInitialRequests) {
    setPrevInitialRequests(initialRequests);
    setRequests(initialRequests);
  }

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

  const counts = React.useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((r) => r.status === "pending").length,
      approved: requests.filter((r) => r.status === "approved").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    }),
    [requests]
  );

  const filteredRequests = React.useMemo(() => {
    return requests.filter((req) => {
      if (activeTab !== "all" && req.status !== activeTab) return false;
      const q = normalizeDigits(searchQuery).toLowerCase().trim();
      if (!q) return true;
      return (
        normalizeDigits(req.technician_name).toLowerCase().includes(q) ||
        normalizeDigits(req.technician_phone).toLowerCase().includes(q) ||
        normalizeDigits(req.technician_whatsapp).toLowerCase().includes(q) ||
        normalizeDigits(req.category_name).toLowerCase().includes(q) ||
        normalizeDigits(req.area_name).toLowerCase().includes(q) ||
        Boolean(req.note && normalizeDigits(req.note).toLowerCase().includes(q))
      );
    });
  }, [requests, activeTab, searchQuery]);

  const totalPages = Math.ceil(filteredRequests.length / PAGE_SIZE);
  const rawPage = isHydrated ? Number(getParam("page", "1")) : initialPage;
  const currentPage =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.min(Math.floor(rawPage), Math.max(1, totalPages))
      : 1;

  const paginatedRequests = React.useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRequests.slice(start, start + PAGE_SIZE);
  }, [filteredRequests, currentPage]);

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

      <SubscriptionsToolbar
        activeTab={activeTab}
        onTabChange={(tab) =>
          setParams({ tab: tab === "all" ? null : tab, page: null })
        }
        counts={counts}
        searchQuery={searchQuery}
        onSearchChange={setDraftQuery}
      />

      <SubscriptionsTable
        requests={paginatedRequests}
        onViewReceipt={(req) => {
          setModalError(null);
          openModal("receipt", req.id);
        }}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredRequests.length}
        pageSize={PAGE_SIZE}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      <ReceiptModal
        isOpen={rawModal === "receipt" && Boolean(selectedRequest)}
        onClose={handleCloseModal}
        request={selectedRequest}
        onApprove={handleApprove}
        onReject={handleReject}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
