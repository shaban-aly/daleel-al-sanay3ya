"use client";

import * as React from "react";
import { AlertCircle, MessageSquare, Phone, MessageCircle, Save, Trash2 } from "lucide-react";
import {
  Modal,
  Button,
  Textarea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui";
import { cn, formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import type { ContactMessageItem, ContactMessageStatus } from "../types";
import { formatMessageDate, MESSAGE_STATUS_META } from "./message-config";

export interface MessageDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: ContactMessageItem | null;
  onSave: (id: string, status: ContactMessageStatus, adminNote: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const MessageDetailsModal: React.FC<MessageDetailsModalProps> = ({
  isOpen,
  onClose,
  message,
  onSave,
  onDelete,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [status, setStatus] = React.useState<ContactMessageStatus>("new");
  const [adminNote, setAdminNote] = React.useState("");
  const [noteError, setNoteError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const [prevSyncKey, setPrevSyncKey] = React.useState<string | null>(null);
  const syncKey =
    isOpen && message
      ? `${message.id}:${message.status}:${message.admin_note ?? ""}`
      : null;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen && message) {
      setStatus(message.status);
      setAdminNote(message.admin_note ?? "");
      setNoteError(null);
      setConfirmDelete(false);
    }
  }

  if (!message) return null;

  const statusMeta = MESSAGE_STATUS_META[message.status];
  const telUrl = formatTelUrl(message.phone);
  const replyPrompt = `مرحباً ${message.sender_name}، بخصوص رسالتك في دليل الصنايعية (${message.subject}): `;
  const whatsappUrl = formatEgyptianWhatsAppUrl(message.phone, replyPrompt);

  const handleSave = async () => {
    if (adminNote.trim().length > 1000) {
      setNoteError("يجب ألا تتجاوز الملاحظة الإدارية 1000 حرف");
      return;
    }
    setNoteError(null);
    onClearError?.();
    await onSave(message.id, status, adminNote);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2">
          <MessageSquare className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>تفاصيل رسالة التواصل</span>
        </div>
      }
      description={`رسالة واردة من ${message.sender_name}`}
      footer={
        <div className="flex flex-col gap-3 w-full">
          {confirmDelete && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-danger/10 border border-danger/30 rounded-xl p-3">
              <span className="text-xs font-bold text-foreground">
                هل أنت متأكد من حذف هذه الرسالة نهائياً؟
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isProcessing}
                  className="min-h-10 text-xs px-3 flex-1 sm:flex-initial"
                >
                  تراجع
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => onDelete(message.id)}
                  isLoading={isProcessing}
                  loadingText="جاري الحذف..."
                  className="min-h-10 text-xs px-3 flex-1 sm:flex-initial"
                >
                  تأكيد الحذف
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isProcessing}
                className="min-h-11 text-sm flex-1 sm:flex-initial"
              >
                إغلاق
              </Button>
              {!confirmDelete && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isProcessing}
                  icon={<Trash2 className="size-4" />}
                  className="min-h-11 text-sm flex-1 sm:flex-initial"
                >
                  حذف
                </Button>
              )}
            </div>

            <Button
              type="button"
              variant="primary"
              onClick={handleSave}
              isLoading={isProcessing}
              loadingText="جاري الحفظ..."
              icon={<Save className="size-4" />}
              className="min-h-11 text-sm w-full sm:w-auto"
            >
              حفظ الحالة والملاحظة
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 min-w-0">
        {modalError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-danger/15 border border-danger text-xs font-semibold text-foreground flex items-center gap-2"
          >
            <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="bg-elevated border border-border-strong rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-foreground">{message.sender_name}</h3>
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-card text-foreground border border-border mt-1">
                {message.subject}
              </span>
            </div>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
                statusMeta.badgeClass
              )}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
            <span>
              الهاتف:{" "}
              <span dir="ltr" className="font-mono font-bold text-foreground tabular-nums">
                {message.phone}
              </span>
            </span>
            <span className="sm:text-end">
              تاريخ الإرسال:{" "}
              <span dir="ltr" className="font-mono tabular-nums text-foreground">
                {formatMessageDate(message.created_at)}
              </span>
            </span>
            {message.reviewed_at && (
              <span>
                تاريخ المراجعة:{" "}
                <span dir="ltr" className="font-mono tabular-nums text-foreground">
                  {formatMessageDate(message.reviewed_at)}
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {telUrl && (
              <a
                href={telUrl}
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                <span>اتصال مباشر</span>
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-action text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>رد عبر واتساب</span>
              </a>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-foreground">نص الرسالة</p>
          <div className="bg-card border border-border rounded-xl p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
            {message.message}
          </div>
        </div>

        <div className="space-y-3 pt-1 min-w-0">
          <Select
            value={status}
            onValueChange={(val) => setStatus(val as ContactMessageStatus)}
            disabled={isProcessing}
          >
            <SelectTrigger label="حالة الرسالة">
              <SelectValue placeholder="اختر الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">جديدة</SelectItem>
              <SelectItem value="read">مقروءة</SelectItem>
              <SelectItem value="replied">تم الرد</SelectItem>
              <SelectItem value="archived">مؤرشفة</SelectItem>
            </SelectContent>
          </Select>

          <Textarea
            label="ملاحظة إدارية (داخلية)"
            value={adminNote}
            onChange={(e) => {
              setAdminNote(e.target.value);
              if (noteError) setNoteError(null);
            }}
            rows={3}
            maxLength={1000}
            disabled={isProcessing}
            placeholder="أضف ملاحظة حول الرد أو المتابعة (بحد أقصى 1000 حرف)..."
            error={noteError || undefined}
          />
        </div>
      </div>
    </Modal>
  );
};
