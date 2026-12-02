"use client";

import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { MailCheck, X } from "lucide-react";
import { Button } from "@/components/ui";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { useHydrated } from "@/lib/hooks/useHydrated";

export interface EmailAuthGateModalProps {
  open: boolean;
  onClose: () => void;
  onContinueWithGoogle: () => void;
  onContinueWithEmail: () => void;
  isGoogleLoading?: boolean;
}

export function EmailAuthGateModal({
  open,
  onClose,
  onContinueWithGoogle,
  onContinueWithEmail,
  isGoogleLoading = false,
}: EmailAuthGateModalProps) {
  const hydrated = useHydrated();
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useBodyScrollLock(hydrated && open);
  useFocusTrap(dialogRef, hydrated && open, { onClose });

  if (!hydrated || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative w-full max-w-md rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--card-shadow)] space-y-4 text-start focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 end-4 inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-elevated hover:text-foreground transition-colors cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3 pe-8">
          <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <MailCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2
              id={titleId}
              className="text-base sm:text-lg font-bold text-foreground leading-snug"
            >
              تأكيد البريد الإلكتروني للحسابات الجديدة
            </h2>
            <p
              id={descId}
              className="text-xs sm:text-sm text-muted-foreground leading-relaxed"
            >
              التسجيل بالبريد الإلكتروني يتطلب فتح رسالة التأكيد في بريدك لإتمام
              التفعيل. إذا أردت الدخول فوراً بدون هذه الخطوة، يمكنك استخدام حساب{" "}
              <span dir="ltr">Google</span>.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <Button
            type="button"
            variant="primary"
            onClick={onContinueWithGoogle}
            isLoading={isGoogleLoading}
            loadingText="جاري التحويل..."
            className="w-full"
          >
            المتابعة بحساب <span dir="ltr">Google</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onContinueWithEmail}
            disabled={isGoogleLoading}
            className="w-full"
          >
            نعم، متابعة بالبريد الإلكتروني
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
