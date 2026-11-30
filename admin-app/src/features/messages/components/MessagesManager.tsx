"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { Pagination } from "@/components/ui";
import { useModalError, useUrlState } from "@/lib/hooks";
import { normalizeDigits } from "@/lib/utils";
import { MessagesToolbar } from "./MessagesToolbar";
import { MessagesTable } from "./MessagesTable";
import { MessageDetailsModal } from "./MessageDetailsModal";
import {
  updateContactMessageAction,
  deleteContactMessageAction,
} from "../actions";
import type {
  ContactMessageItem,
  ContactMessageStatus,
  MessageTabType,
} from "../types";

const PAGE_SIZE = 15;
const emptySubscribe = () => () => {};
const VALID_TABS: ReadonlyArray<MessageTabType> = ["all", "new", "read", "replied", "archived"];

export interface MessagesManagerProps {
  initialMessages: ContactMessageItem[];
  initialTab?: MessageTabType;
  initialQuery?: string;
  initialModal?: string | null;
  initialModalId?: string | null;
  initialPage?: number;
}

export const MessagesManager: React.FC<MessagesManagerProps> = ({
  initialMessages,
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

  const [messages, setMessages] = React.useState<ContactMessageItem[]>(initialMessages);

  const rawTab = (isHydrated ? getParam("tab") || "all" : initialTab) as MessageTabType;
  const activeTab: MessageTabType = VALID_TABS.includes(rawTab) ? rawTab : "all";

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

  const [prevInitialMessages, setPrevInitialMessages] = React.useState(initialMessages);
  if (initialMessages !== prevInitialMessages) {
    setPrevInitialMessages(initialMessages);
    setMessages(initialMessages);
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

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const selectedMessage = React.useMemo<ContactMessageItem | null>(() => {
    if (rawModal === "view" && rawModalId) {
      return messages.find((m) => m.id === rawModalId) || null;
    }
    return null;
  }, [rawModal, rawModalId, messages]);

  const counts = React.useMemo(
    () => ({
      all: messages.length,
      new: messages.filter((m) => m.status === "new").length,
      read: messages.filter((m) => m.status === "read").length,
      replied: messages.filter((m) => m.status === "replied").length,
      archived: messages.filter((m) => m.status === "archived").length,
    }),
    [messages]
  );

  const filteredMessages = React.useMemo(() => {
    const q = normalizeDigits(searchQuery).toLowerCase().trim();
    return messages.filter((msg) => {
      if (activeTab !== "all" && msg.status !== activeTab) return false;
      if (!q) return true;
      return (
        normalizeDigits(msg.sender_name).toLowerCase().includes(q) ||
        normalizeDigits(msg.phone).toLowerCase().includes(q) ||
        normalizeDigits(msg.subject).toLowerCase().includes(q) ||
        normalizeDigits(msg.message).toLowerCase().includes(q)
      );
    });
  }, [messages, activeTab, searchQuery]);

  const rawPage = isHydrated ? Number(getParam("page")) : initialPage;
  const urlPage = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const totalPages = Math.ceil(filteredMessages.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(urlPage, totalPages || 1));

  const paginatedMessages = React.useMemo(
    () => filteredMessages.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredMessages, currentPage]
  );

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    closeModal();
  }, [closeModal, setModalError]);

  const handleSaveMessage = async (id: string, status: ContactMessageStatus, adminNote: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await updateContactMessageAction({ id, status, adminNote });
      if (!res.success) {
        setModalError(res.error || "تعذر حفظ التعديلات");
      } else if (res.data) {
        const updated = res.data;
        setMessages((prev) =>
          prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
        );
        setFeedback({ type: "success", message: "تم تحديث حالة الرسالة والملاحظة بنجاح." });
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

  const handleDeleteMessage = async (id: string) => {
    setIsProcessing(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await deleteContactMessageAction(id);
      if (res.success) {
        setMessages((prev) => prev.filter((item) => item.id !== id));
        setFeedback({ type: "success", message: "تم حذف الرسالة نهائياً." });
        handleCloseModal();
        router.refresh();
      } else {
        setModalError(res.error || "تعذر حذف الرسالة");
      }
    } catch {
      setModalError("حدث خطأ غير متوقع أثناء حذف الرسالة");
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

      <MessagesToolbar
        activeTab={activeTab}
        onTabChange={(tab) =>
          setParams({ tab: tab === "all" ? null : tab, page: null })
        }
        counts={counts}
        searchQuery={searchQuery}
        onSearchChange={setDraftQuery}
      />

      <MessagesTable
        messages={paginatedMessages}
        onViewMessage={(msg) => {
          setModalError(null);
          openModal("view", msg.id);
        }}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredMessages.length}
        pageSize={PAGE_SIZE}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      <MessageDetailsModal
        isOpen={rawModal === "view" && Boolean(selectedMessage)}
        onClose={handleCloseModal}
        message={selectedMessage}
        onSave={handleSaveMessage}
        onDelete={handleDeleteMessage}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
      />
    </div>
  );
};
