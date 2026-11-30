"use client";

import * as React from "react";
import { AlertCircle, ClipboardList, Save, Trash2 } from "lucide-react";
import {
  Button,
  Modal,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import type { ServiceRequestItem, ServiceRequestStatus } from "../types";
import { ServiceRequestSummaryCard } from "./ServiceRequestSummaryCard";

export interface ServiceRequestDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: ServiceRequestItem | null;
  onSave: (
    id: string,
    status: ServiceRequestStatus,
    adminNote: string
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const ServiceRequestDetailsModal: React.FC<
  ServiceRequestDetailsModalProps
> = ({
  isOpen,
  onClose,
  request,
  onSave,
  onDelete,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [status, setStatus] = React.useState<ServiceRequestStatus>("new");
  const [adminNote, setAdminNote] = React.useState("");
  const [noteError, setNoteError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const [prevSyncKey, setPrevSyncKey] = React.useState<string | null>(null);
  const syncKey =
    isOpen && request
      ? `${request.id}:${request.status}:${request.admin_note ?? ""}`
      : null;

  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen && request) {
      setStatus(request.status);
      setAdminNote(request.admin_note ?? "");
      setNoteError(null);
      setConfirmDelete(false);
    }
  }

  if (!request) return null;

  const handleSave = async () => {
    if (adminNote.trim().length > 1000) {
      setNoteError("يجب ألا تتجاوز الملاحظة الإدارية 1000 حرف");
      return;
    }
    setNoteError(null);
    onClearError?.();
    await onSave(request.id, status, adminNote);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2">
          <ClipboardList className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>تفاصيل طلب توفير فني</span>
        </div>
      }
      description={`طلب رقم ${request.reference_code} من ${request.client_name}`}
      footer={
        <div className="flex flex-col gap-3 w-full">
          {confirmDelete && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-danger/10 border border-danger/30 rounded-xl p-3">
              <span className="text-xs font-bold text-foreground">
                هل أنت متأكد من حذف هذا الطلب نهائياً؟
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
                  onClick={() => onDelete(request.id)}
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

        <ServiceRequestSummaryCard request={request} />

        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-foreground">وصف المشكلة / الطلب</p>
          <div className="bg-card border border-border rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap break-words">
            {request.description?.trim() ? (
              <span className="text-foreground">{request.description}</span>
            ) : (
              <span className="text-muted-foreground">
                لم يضف العميل تفاصيل إضافية.
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 pt-1 min-w-0">
          <Select
            value={status}
            onValueChange={(val) => setStatus(val as ServiceRequestStatus)}
            disabled={isProcessing}
          >
            <SelectTrigger label="حالة الطلب">
              <SelectValue placeholder="اختر الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">جديد</SelectItem>
              <SelectItem value="in_progress">قيد المتابعة</SelectItem>
              <SelectItem value="completed">مكتمل</SelectItem>
              <SelectItem value="cancelled">ملغي</SelectItem>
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
            placeholder="أضف ملاحظة حول التواصل مع العميل أو ترشيح الصنايعي (بحد أقصى 1000 حرف)..."
            error={noteError || undefined}
          />
        </div>
      </div>
    </Modal>
  );
};
