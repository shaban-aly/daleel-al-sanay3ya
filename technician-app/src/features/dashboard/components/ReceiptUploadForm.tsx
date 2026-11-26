"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Upload } from "lucide-react";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { IdCardUploader } from "@/features/onboarding";
import { submitRenewalRequestAction } from "../actions";
import type {
  PlanCode,
  RenewalRequestActionState,
  SubscriptionPlan,
} from "../types";

export interface ReceiptUploadFormProps {
  plans: SubscriptionPlan[];
  selectedPlanCode: PlanCode;
  onPlanChange: (code: PlanCode) => void;
  hasPendingRequest: boolean;
}

const initialState: RenewalRequestActionState = {};

export function ReceiptUploadForm({
  plans,
  selectedPlanCode,
  onPlanChange,
  hasPendingRequest,
}: ReceiptUploadFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitRenewalRequestAction,
    initialState
  );
  const [note, setNote] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  if (hasPendingRequest) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm font-semibold text-foreground"
      >
        <Clock className="size-5 shrink-0 mt-0.5 text-warning" strokeWidth={2} aria-hidden="true" />
        <div className="space-y-1">
          <p>لديك طلب تجديد قيد المراجعة حالياً</p>
          <p className="text-xs font-normal text-muted-foreground leading-relaxed">
            تقوم الإدارة بمراجعة الإيصال المرسل وتمديد الاشتراك. لا يمكن رفع إيصال جديد حتى البت في الطلب الحالي.
          </p>
        </div>
      </div>
    );
  }

  function handleAction(formData: FormData) {
    formData.set("planCode", selectedPlanCode);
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
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-semibold text-danger"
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

      <form action={handleAction} className="space-y-4" noValidate>
        <Select
          value={selectedPlanCode}
          onValueChange={(val) => onPlanChange(val as PlanCode)}
        >
          <SelectTrigger label="الباقة المطلوبة" error={state.fieldErrors?.planCode}>
            <SelectValue placeholder="اختر الباقة" />
          </SelectTrigger>
          <SelectContent>
            {plans.map((plan) => (
              <SelectItem key={plan.code} value={plan.code}>
                {plan.name_ar} — {plan.price_egp} ج.م ({plan.duration_days} يوم)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <IdCardUploader
          label="صورة إيصال الدفع"
          emptyPrompt="اضغط لتصوير الإيصال أو اختيار صورة"
          helperText="JPG أو PNG أو WebP — تُضغط تلقائياً لأقل من 400 كيلوبايت"
          disabled={isPending}
          error={state.fieldErrors?.receipt}
          onFileReady={setReceiptFile}
          onCompressingChange={setIsCompressing}
        />

        <Textarea
          name="note"
          label="ملاحظة إضافية (اختياري)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="مثال: رقم المحفظة المحوّل منها أو أي تفاصيل مفيدة..."
          maxLength={300}
          className="min-h-20"
          error={state.fieldErrors?.note}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={isCompressing || plans.length === 0}
          loadingText="جاري رفع الإيصال..."
          icon={<Upload className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          إرسال إيصال التجديد للمراجعة
        </Button>
      </form>
    </div>
  );
}
