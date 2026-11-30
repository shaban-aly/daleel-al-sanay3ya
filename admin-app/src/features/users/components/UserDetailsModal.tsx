"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpLeft, User, Ban, ShieldCheck, Trash2, AlertTriangle } from "lucide-react";
import { Modal, Button, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { AdminClientUser } from "../types";
import {
  formatUserDate,
  getUserDerivedStatus,
  USER_STATUS_META,
} from "./user-config";

export interface UserDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AdminClientUser | null;
  onBan: (userId: string, reason: string) => Promise<void>;
  onUnban: (userId: string) => Promise<void>;
  onSoftPurge: (userId: string) => Promise<void>;
  isProcessing: boolean;
  modalError?: string | null;
  onClearError?: () => void;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
  isOpen,
  onClose,
  user,
  onBan,
  onUnban,
  onSoftPurge,
  isProcessing,
  modalError,
  onClearError,
}) => {
  const [banReason, setBanReason] = React.useState(user?.banned_reason ?? "");
  const [reasonError, setReasonError] = React.useState<string | null>(null);
  const [confirmPurge, setConfirmPurge] = React.useState(false);

  if (!user) return null;

  const statusKey = getUserDerivedStatus(user);
  const statusMeta = USER_STATUS_META[statusKey];

  const handleBan = async () => {
    const trimmed = banReason.trim();
    if (!trimmed) {
      setReasonError("يرجى كتابة سبب الحظر قبل المتابعة");
      return;
    }
    if (trimmed.length > 500) {
      setReasonError("يجب ألا يتجاوز سبب الحظر 500 حرف");
      return;
    }
    setReasonError(null);
    await onBan(user.user_id, trimmed);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isProcessing ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2">
          <User className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>تفاصيل حساب العميل وإدارته</span>
        </div>
      }
      description={`ملف العميل ${user.full_name}`}
      footer={
        <div className="flex flex-col gap-3 w-full">
          {confirmPurge && !user.is_deleted && (
            <div className="flex flex-col gap-3 bg-danger/10 border border-danger/30 rounded-xl p-3.5">
              <div className="flex items-start gap-2 text-xs font-bold text-foreground leading-relaxed">
                <AlertTriangle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  تأكيد نهائي: سيتم إخفاء وحذف بيانات هذا العميل (الاسم والهاتف) وحظر الحساب نهائياً وحذف جميع تقييماته للصنايعية وإعادة حساب متوسط التقييمات. هل تريد المتابعة؟
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmPurge(false)}
                  disabled={isProcessing}
                  className="min-h-10 text-xs px-3"
                >
                  تراجع
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => onSoftPurge(user.user_id)}
                  isLoading={isProcessing}
                  loadingText="جاري التطهير..."
                  className="min-h-10 text-xs px-3"
                >
                  تأكيد الحذف والتطهير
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
              {!user.is_deleted && !confirmPurge && (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setConfirmPurge(true)}
                  disabled={isProcessing}
                  icon={<Trash2 className="size-4" />}
                  className="min-h-11 text-sm flex-1 sm:flex-initial"
                >
                  حذف وتطهير الحساب
                </Button>
              )}
            </div>

            {!user.is_deleted && (
              user.is_banned ? (
                <Button
                  type="button"
                  variant="action"
                  onClick={() => onUnban(user.user_id)}
                  isLoading={isProcessing}
                  loadingText="جاري فك الحظر..."
                  icon={<ShieldCheck className="size-4" />}
                  className="min-h-11 text-sm w-full sm:w-auto"
                >
                  فك الحظر
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="danger"
                  onClick={handleBan}
                  isLoading={isProcessing}
                  loadingText="جاري الحظر..."
                  icon={<Ban className="size-4" />}
                  className="min-h-11 text-sm w-full sm:w-auto"
                >
                  حظر العميل
                </Button>
              )
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4 min-w-0">
        {modalError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger bg-danger/15 p-3 text-xs font-bold text-foreground"
          >
            <AlertCircle className="size-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
            <span>{modalError}</span>
          </div>
        )}
        <div className="bg-elevated border border-border-strong rounded-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0 max-w-full">
              <h3 className="text-base font-bold text-foreground truncate">
                {user.full_name}
              </h3>
              <p
                dir="ltr"
                title={user.email}
                className="text-xs font-mono text-muted-foreground tabular-nums mt-0.5 text-end w-fit max-w-full truncate"
              >
                {user.email}
              </p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-border text-xs text-muted-foreground">
            <div>
              الهاتف:{" "}
              {user.phone ? (
                <span dir="ltr" className="font-mono font-bold text-foreground tabular-nums">
                  {user.phone}
                </span>
              ) : (
                <span className="text-foreground font-semibold">غير مسجل</span>
              )}
            </div>
            <div className="sm:text-end">
              مزود الدخول:{" "}
              <span className="font-bold text-foreground">
                {user.auth_provider === "google" ? (
                  <span dir="ltr">Google</span>
                ) : (
                  "البريد الإلكتروني"
                )}
              </span>
            </div>
            <div>
              اكتمال الملف:{" "}
              <span className="font-bold text-foreground">
                {user.profile_completed ? "مكتمل" : "غير مكتمل"}
              </span>
            </div>
            <div className="sm:text-end flex flex-wrap items-center sm:justify-end gap-2">
              <span>
                عدد التقييمات:{" "}
                <span dir="ltr" className="font-bold text-foreground tabular-nums">
                  {user.reviews_count}
                </span>
              </span>
              {user.reviews_count > 0 && !user.is_deleted && (
                <Link
                  href={`/reviews?q=${encodeURIComponent(user.email)}`}
                  className="inline-flex items-center gap-1 font-bold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                >
                  <span>عرض التقييمات</span>
                  <ArrowUpLeft className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div>
              تاريخ التسجيل:{" "}
              <span dir="ltr" className="font-mono tabular-nums text-foreground">
                {formatUserDate(user.created_at)}
              </span>
            </div>
            {user.banned_at && (
              <div className="sm:text-end">
                تاريخ الحظر:{" "}
                <span dir="ltr" className="font-mono tabular-nums text-foreground">
                  {formatUserDate(user.banned_at)}
                </span>
              </div>
            )}
            {user.deleted_at && (
              <div className="sm:text-end">
                تاريخ الحذف:{" "}
                <span dir="ltr" className="font-mono tabular-nums text-foreground">
                  {formatUserDate(user.deleted_at)}
                </span>
              </div>
            )}
          </div>
        </div>

        {user.is_deleted ? (
          <div className="bg-card border border-border rounded-xl p-4 text-xs text-muted-foreground leading-relaxed">
            تم حذف هذا الحساب وتطهير بياناته الشخصية وحذف جميع تقييماته نهائياً.
          </div>
        ) : (
          <div className="space-y-2 min-w-0">
            <Textarea
              label="سبب الحظر (إلزامي عند حظر العميل)"
              value={banReason}
              onChange={(e) => {
                setBanReason(e.target.value);
                if (reasonError) setReasonError(null);
                if (modalError && onClearError) onClearError();
              }}
              rows={3}
              maxLength={500}
              disabled={isProcessing || user.is_banned}
              placeholder="اكتب سبب حظر الحساب (مثال: تكرار إساءة في التقييمات)..."
              error={reasonError ?? undefined}
              helperText={
                user.is_banned
                  ? "الحساب محظور حالياً؛ يمكنك فك الحظر لإتاحة التقييم من جديد."
                  : "عند حظر العميل تختفي تقييماته تلقائياً من الدليل العام."
              }
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
