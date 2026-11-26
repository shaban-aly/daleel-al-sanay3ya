"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import { IdCardUploader } from "@/features/onboarding";
import { reuploadRejectedIdCardAction } from "../actions";
import type { ReuploadIdCardActionState } from "../types";

export interface RejectedIdReuploadFormProps {
  rejectionReason: string | null;
}

const initialState: ReuploadIdCardActionState = {};

export function RejectedIdReuploadForm({
  rejectionReason,
}: RejectedIdReuploadFormProps) {
  const [state, formAction, isPending] = useActionState(
    reuploadRejectedIdCardAction,
    initialState
  );
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  function handleAction(formData: FormData) {
    if (idCardFile) {
      formData.set("idCard", idCardFile);
    } else {
      formData.delete("idCard");
    }
    return formAction(formData);
  }

  return (
    <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-bold text-danger">
          <AlertCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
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
          className="flex items-start gap-2 rounded-xl border border-danger/40 bg-card p-3 text-xs font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action" strokeWidth={2} aria-hidden="true" />
          <span>{state.success}</span>
        </div>
      )}

      <form action={handleAction} className="space-y-3">
        <IdCardUploader
          label="إعادة رفع صورة وجه البطاقة"
          disabled={isPending}
          onFileReady={setIdCardFile}
          onCompressingChange={setIsCompressing}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={!idCardFile || isCompressing}
          loadingText="جاري الرفع..."
          icon={<Upload className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          إرسال البطاقة الجديدة للمراجعة
        </Button>
      </form>
    </div>
  );
}
