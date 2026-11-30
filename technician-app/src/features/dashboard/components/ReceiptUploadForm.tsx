"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { IdCardUploader } from "@/features/onboarding";
import { submitRenewalRequestAction } from "../subscription-actions";
import { formatMetricNumber } from "../analytics";
import type {
  RenewalRequestActionState,
  SubscriptionPlan,
  VerificationStatus,
} from "../types";
import { ReceiptUploadLockNotice } from "./ReceiptUploadLockNotice";

export interface ReceiptUploadFormProps {
  selectedPlan: SubscriptionPlan | null;
  plansCount: number;
  hasPendingRequest: boolean;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  technicianName?: string;
  adminWhatsapp?: string;
}

const initialState: RenewalRequestActionState = {};
const UPLOAD_CONNECTION_ERROR =
  "حدث خطأ في الاتصال أثناء رفع الصورة، يرجى التأكد من الإنترنت والمحاولة مرة أخرى";

export function ReceiptUploadForm({
  selectedPlan,
  plansCount,
  hasPendingRequest,
  verificationStatus,
  isActive,
  technicianName,
  adminWhatsapp,
}: ReceiptUploadFormProps) {
  const [note, setNote] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  const [state, formAction, isPending] = useActionState(
    async (prevState: RenewalRequestActionState, formData: FormData) => {
      try {
        const result = await submitRenewalRequestAction(prevState, formData);
        if (result.success) {
          setNote("");
          setReceiptFile(null);
          setUploaderKey((prev) => prev + 1);
        }
        return result;
      } catch (err) {
        const digest = (err as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
          throw err;
        }
        return { error: UPLOAD_CONNECTION_ERROR };
      }
    },
    initialState
  );

  const receiptTriggerRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const errors = state.fieldErrors;
    if (!errors) return;
    if (errors.receipt) receiptTriggerRef.current?.focus();
    else if (errors.note) noteRef.current?.focus();
  }, [state.fieldErrors]);

  if (verificationStatus !== "approved" || !isActive || hasPendingRequest) {
    return (
      <ReceiptUploadLockNotice
        verificationStatus={verificationStatus}
        isActive={isActive}
        hasPendingRequest={hasPendingRequest}
        technicianName={technicianName}
        adminWhatsapp={adminWhatsapp}
      />
    );
  }

  function handleAction(formData: FormData) {
    formData.set("planCode", selectedPlan?.code ?? "");
    formData.set("note", note);
    if (receiptFile) {
      formData.set("receipt", receiptFile);
    } else {
      formData.delete("receipt");
    }
    return formAction(formData);
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-elevated/50 p-4">
      <div className="space-y-1 text-start">
        <h3 className="text-base font-bold text-foreground">
          رفع إيصال التحويل للتجديد
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          بعد تحويل مبلغ الباقة، ارفع صورة الإيصال أو لقطة الشاشة ليتم تفعيل اشتراكك.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-semibold text-danger-text"
        >
          <AlertCircle
            className="size-4 shrink-0 mt-0.5"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{state.success}</span>
        </div>
      )}

      <form
        action={handleAction}
        autoComplete="off"
        className="space-y-4"
        noValidate
      >
        <input
          type="hidden"
          name="planCode"
          value={selectedPlan?.code ?? ""}
        />

        {selectedPlan && (
          <div className="space-y-1 text-start">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs">
              <span className="font-semibold text-foreground">
                الباقة المختارة:{" "}
                <span className="font-bold">{selectedPlan.name_ar}</span> —{" "}
                <span dir="ltr" className="tabular-nums font-bold text-accent-text">
                  {formatMetricNumber(selectedPlan.price_egp)}
                </span>{" "}
                ج.م
              </span>
              {plansCount > 1 && (
                <a
                  href="#plans-grid"
                  className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
                >
                  تغيير
                </a>
              )}
            </div>
            {state.fieldErrors?.planCode && (
              <p role="alert" className="text-xs font-semibold text-danger-text">
                {state.fieldErrors.planCode}
              </p>
            )}
          </div>
        )}

        <IdCardUploader
          key={uploaderKey}
          label="صورة إيصال الدفع"
          emptyPrompt="اضغط لاختيار صورة الإيصال"
          enableSourceChoice={false}
          compressionOptions={{ maxBytes: 680 * 1024, maxWidthOrHeight: 1600 }}
          disabled={isPending}
          triggerRef={receiptTriggerRef}
          error={state.fieldErrors?.receipt}
          onFileReady={setReceiptFile}
          onCompressingChange={setIsCompressing}
        />

        <Textarea
          ref={noteRef}
          name="note"
          label="ملاحظة إضافية (اختياري)"
          autoComplete="off"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="مثال: رقم المحفظة المحوّل منها أو أي تفاصيل مفيدة…"
          maxLength={300}
          className="min-h-20"
          error={state.fieldErrors?.note}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={isCompressing || plansCount === 0 || !selectedPlan}
          loadingText="جاري رفع الإيصال…"
          icon={<Upload className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          إرسال إيصال التجديد للمراجعة
        </Button>
      </form>
    </div>
  );
}
