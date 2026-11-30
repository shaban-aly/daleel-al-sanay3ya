"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useModalError, useUrlState } from "@/lib/hooks";
import { filterServiceRequests } from "./request-config";
import { ServiceRequestsToolbar } from "./ServiceRequestsToolbar";
import { ServiceRequestsTable } from "./ServiceRequestsTable";
import { ServiceRequestDetailsModal } from "./ServiceRequestDetailsModal";
import { deleteServiceRequestAction, updateServiceRequestAction } from "../actions";
import type {
  ServiceRequestItem,
  ServiceRequestStatus,
  ServiceRequestTabType,
} from "../types";

const PAGE_SIZE = 15;
const emptySubscribe = () => () => {};
const VALID_TABS: ReadonlyArray<ServiceRequestTabType> = [
  "all",
  "new",
  "in_progress",
  "completed",
  "cancelled",
];

export interface ServiceRequestsManagerProps {
  initialRequests: ServiceRequestItem[];
  initialTab?: ServiceRequestTabType;
  initialQuery?: string;
  initialModal?: string | null;
  initialModalId?: string | null;
  initialPage?: number;
}

export const ServiceRequestsManager: React.FC<ServiceRequestsManagerProps> = ({
  initialRequests,
  initialTab = "all",
  initialQuery = "",
  initialModal = null,
  initialModalId = null,
  initialPage = 1,
}) => {
  const router = useRouter();
  const { getParam, setParam, setParams, openModal, closeModal, activeModal, activeId } =
    useUrlState();

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [overrides, setOverrides] = React.useState<Record<string, Partial<ServiceRequestItem>>>({});
  const [deletedIds, setDeletedIds] = React.useState<string[]>([]);
  const [prevInitialRequests, setPrevInitialRequests] = React.useState(initialRequests);
  if (initialRequests !== prevInitialRequests) {
    setPrevInitialRequests(initialRequests);
    setOverrides({});
    setDeletedIds([]);
  }

  const rawTab = (isHydrated ? getParam("tab") || "all" : initialTab) as ServiceRequestTabType;
  const activeTab: ServiceRequestTabType = VALID_TABS.includes(rawTab) ? rawTab : "all";

  const urlQ = isHydrated ? getParam("q") : initialQuery;
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;

  const rawModal = isHydrated ? activeModal : initialModal;
  const rawModalId = isHydrated ? activeId : initialModalId;
  const { modalError, setModalError } = useModalError(rawModal, rawModalId);

  const [isProcessing, setIsProcessing] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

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

  const requests = React.useMemo(
    () =>
      initialRequests
        .filter((item) => !deletedIds.includes(item.id))
        .map((item) => (overrides[item.id] ? { ...item, ...overrides[item.id] } : item)),
    [initialRequests, overrides, deletedIds]
  );

  const selectedRequest = React.useMemo<ServiceRequestItem | null>(() => {
    if (rawModal === "view" && rawModalId) {
      return requests.find((r) => r.id === rawModalId) ?? null;
    }
    return null;
  }, [rawModal, rawModalId, requests]);

  const counts = React.useMemo(
    () => ({
      all: requests.length,
      new: requests.filter((r) => r.status === "new").length,
      in_progress: requests.filter((r) => r.status === "in_progress").length,
      completed: requests.filter((r) => r.status === "completed").length,
      cancelled: requests.filter((r) => r.status === "cancelled").length,
    }),
    [requests]
  );

  const filteredRequests = React.useMemo(
    () => filterServiceRequests(requests, activeTab, searchQuery),
    [requests, activeTab, searchQuery]
  );

  const rawPage = isHydrated ? Number(getParam("page")) : initialPage;
  const urlPage = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const totalPages = Math.ceil(filteredRequests.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(urlPage, totalPages || 1));

  const paginatedRequests = React.useMemo(
    () => filteredRequests.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredRequests, currentPage]
  );

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const handleSaveRequest = async (id: string, status: ServiceRequestStatus, adminNote: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await updateServiceRequestAction({ id, status, adminNote });
      if (!res.success) {
        setModalError(res.error || "تعذر حفظ التعديلات");
      } else if (res.data) {
        const updated = res.data;
        setOverrides((prev) => ({ ...prev, [id]: { ...prev[id], ...updated } }));
        setFeedback({ type: "success", message: "تم تحديث حالة الطلب والملاحظة الإدارية بنجاح." });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError("تعذر حفظ التعديلات");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حفظ التعديلات");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await deleteServiceRequestAction(id);
      if (res.success) {
        setDeletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setFeedback({ type: "success", message: "تم حذف الطلب نهائياً." });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(res.error || "تعذر حذف الطلب");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حذف الطلب");
    } finally {
      setIsProcessing(false);
    }
  };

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

      <ServiceRequestsToolbar
        activeTab={activeTab}
        onTabChange={(tab) => setParams({ tab: tab === "all" ? null : tab, page: null })}
        counts={counts}
        searchQuery={searchQuery}
        onSearchChange={setDraftQuery}
      />

      <ServiceRequestsTable
        requests={paginatedRequests}
        onViewRequest={(req) => {
          setModalError(null);
          openModal("view", req.id);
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

      <ServiceRequestDetailsModal
        isOpen={rawModal === "view" && Boolean(selectedRequest)}
        onClose={handleCloseModal}
        request={selectedRequest}
        onSave={handleSaveRequest}
        onDelete={handleDeleteRequest}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
