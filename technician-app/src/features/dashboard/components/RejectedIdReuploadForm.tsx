"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ShieldCheck, Upload } from "lucide-react";
import { Button, Card, WhatsAppIcon } from "@/components/ui";
import { IdCardUploader } from "@/features/onboarding";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import { reuploadRejectedIdCardAction } from "../verification-actions";
import type { ReuploadIdCardActionState } from "../types";

export interface RejectedIdReuploadFormProps {
  rejectionReason: string | null;
  adminWhatsapp?: string;
}

const initialState: ReuploadIdCardActionState = {};
const UPLOAD_CONNECTION_ERROR =
  "حدث خطأ في الاتصال أثناء رفع الصورة، يرجى التأكد من الإنترنت والمحاولة مرة أخرى";

export function RejectedIdReuploadForm({
  rejectionReason,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
}: RejectedIdReuploadFormProps) {
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const idCardTriggerRef = useRef<HTMLButtonElement>(null);

  const [state, formAction, isPending] = useActionState(
    async (prevState: ReuploadIdCardActionState, formData: FormData) => {
      try {
        const result = await reuploadRejectedIdCardAction(prevState, formData);
        if (result.success) {
          setIdCardFile(null);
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

  useEffect(() => {
    if (state.fieldErrors?.idCard) {
      idCardTriggerRef.current?.focus();
    }
  }, [state.fieldErrors]);

  const supportWhatsappUrl = formatEgyptianWhatsAppUrl(
    adminWhatsapp,
    "السلام عليكم، أحتاج مساعدة بخصوص إعادة رفع صورة البطاقة في بوابة الصنايعية."
  );

  function handleAction(formData: FormData) {
    if (idCardFile) {
      formData.set("idCard", idCardFile);
    } else {
      formData.delete("idCard");
    }
    return formAction(formData);
  }

  return (
    <Card className="border-danger/40 bg-danger/5 p-4 md:p-5 space-y-4">
      <div className="space-y-1 text-start">
        <div className="flex items-center gap-2 text-sm font-bold text-danger-text">
          <AlertCircle
            className="size-4 shrink-0"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>سبب رفض البطاقة السابقة</span>
        </div>
        <p className="text-sm text-foreground leading-relaxed">
          {rejectionReason?.trim() ||
            "الصورة غير واضحة أو غير مكتملة. يرجى إعادة تصوير وجه البطاقة بإضاءة واضحة."}
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/40 bg-card p-3 text-xs font-semibold text-danger-text"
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

      <form action={handleAction} className="space-y-3" noValidate>
        <IdCardUploader
          key={uploaderKey}
          label="إعادة رفع صورة وجه البطاقة"
          disabled={isPending}
          triggerRef={idCardTriggerRef}
          error={state.fieldErrors?.idCard}
          onFileReady={setIdCardFile}
          onCompressingChange={setIsCompressing}
        />

        <p className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground leading-relaxed text-start">
          <ShieldCheck
            className="size-4 shrink-0 mt-0.5 text-accent-text"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>
            تُحفظ صورة البطاقة في مخزن خاص مشفر لغرض التحقق الإداري فقط ولا تظهر للعملاء نهائياً.
          </span>
        </p>

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={isCompressing}
          loadingText="جاري الرفع…"
          icon={<Upload className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          إرسال البطاقة الجديدة للمراجعة
        </Button>

        {supportWhatsappUrl && (
          <a
            href={supportWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-4 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <WhatsAppIcon className="size-4 text-action-text" />
            <span>تواصل مع دعم الإدارة عبر واتساب</span>
          </a>
        )}
      </form>
    </Card>
  );
}
