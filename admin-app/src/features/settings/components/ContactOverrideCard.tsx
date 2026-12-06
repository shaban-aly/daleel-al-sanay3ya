"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  PhoneForwarded,
  Plus,
  Save,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { updateContactOverrideAction } from "../actions";
import type { ContactOverrideConfig } from "../types";
import { MAX_CONTACT_OVERRIDE_NUMBERS } from "../utils";
import { ContactOverrideNumberRow } from "./ContactOverrideNumberRow";

export interface ContactOverrideCardProps {
  initialConfig: ContactOverrideConfig;
}

function toEditableNumbers(numbers: readonly string[]): string[] {
  return numbers.length > 0 ? [...numbers] : [""];
}

export const ContactOverrideCard: React.FC<ContactOverrideCardProps> = ({
  initialConfig,
}) => {
  const router = useRouter();
  const [enabled, setEnabled] = React.useState(initialConfig.enabled);
  const [numbers, setNumbers] = React.useState<string[]>(() =>
    toEditableNumbers(initialConfig.numbers)
  );
  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [prevInitial, setPrevInitial] = React.useState(initialConfig);
  if (
    initialConfig.enabled !== prevInitial.enabled ||
    initialConfig.numbers.length !== prevInitial.numbers.length ||
    initialConfig.numbers.some((val, idx) => val !== prevInitial.numbers[idx])
  ) {
    setPrevInitial(initialConfig);
    setEnabled(initialConfig.enabled);
    setNumbers(toEditableNumbers(initialConfig.numbers));
  }

  const nonEmptyCount = numbers.filter((n) => n.trim().length > 0).length;

  const handleToggleEnabled = () => {
    setFeedback(null);
    setEnabled((prev) => !prev);
  };

  const handleNumberChange = (index: number, value: string) => {
    setFeedback(null);
    setNumbers((prev) =>
      prev.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleAddRow = () => {
    if (numbers.length >= MAX_CONTACT_OVERRIDE_NUMBERS) return;
    setFeedback(null);
    setNumbers((prev) => [...prev, ""]);
  };

  const handleRemoveRow = (index: number) => {
    setFeedback(null);
    setNumbers((prev) => {
      if (prev.length <= 1) {
        return [""];
      }
      const next = prev.filter((_, idx) => idx !== index);
      return next.length > 0 ? next : [""];
    });
  };

  const handleSave = async () => {
    setFeedback(null);
    setIsSaving(true);
    try {
      const result = await updateContactOverrideAction({
        enabled,
        numbers,
      });

      if (!result.success) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      if (result.data) {
        setEnabled(result.data.enabled);
        setNumbers(toEditableNumbers(result.data.numbers));
      }
      setFeedback({
        type: "success",
        text: "تم حفظ إعدادات تحويل أرقام التواصل بنجاح.",
      });
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-4 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <PhoneForwarded
                className="size-5 text-accent shrink-0"
                aria-hidden="true"
              />
              <CardTitle className="text-base">
                تحويل اتصالات الفنيين لأرقام الإدارة
              </CardTitle>
            </div>
            <CardDescription>
              عند التشغيل، يتم توزيع الأرقام المضافة عشوائياً بالتساوي على
              الفنيين (نفس الرقم للاتصال والواتساب)، ما عدا الفنيين المستثنيين
              من صفحة الصنايعية.
            </CardDescription>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                enabled
                  ? "bg-action/15 text-foreground border-action/40"
                  : "bg-elevated text-muted-foreground border-border"
              }`}
            >
              {enabled ? "مفعّل" : "معطّل"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="تفعيل أو تعطيل تحويل اتصالات الفنيين لأرقام الإدارة"
              onClick={handleToggleEnabled}
              disabled={isSaving}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                enabled
                  ? "bg-accent justify-end"
                  : "bg-border-strong justify-start"
              }`}
            >
              <span className="size-6 rounded-full bg-card shadow-xs transition-transform" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        {enabled && nonEmptyCount === 0 && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/15 px-3.5 py-2.5 text-xs font-semibold text-foreground"
          >
            <AlertCircle
              className="size-4 text-warning shrink-0"
              aria-hidden="true"
            />
            <span>
              يرجى إدخال رقم موبايل مصري صحيح واحد على الأقل قبل حفظ التفعيل.
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-muted-foreground">
              أرقام الإدارة الموزعة على الدليل العام
            </span>
            <span
              dir="ltr"
              className="text-xs font-semibold tabular-nums text-muted-foreground bg-elevated border border-border rounded-lg px-2 py-0.5"
            >
              {nonEmptyCount} / {MAX_CONTACT_OVERRIDE_NUMBERS}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {numbers.map((num, idx) => {
              const isOnlyRow = numbers.length <= 1;
              const isDeleteDisabled =
                isOnlyRow && (enabled || num.trim().length === 0);
              const deleteTitle = isOnlyRow
                ? enabled
                  ? "لا يمكن مسح الرقم الوحيد أثناء تفعيل الميزة"
                  : "مسح الرقم"
                : "حذف الرقم";

              return (
                <ContactOverrideNumberRow
                  key={idx}
                  index={idx}
                  value={num}
                  isSaving={isSaving}
                  isDeleteDisabled={isDeleteDisabled}
                  deleteTitle={deleteTitle}
                  onChange={handleNumberChange}
                  onRemove={handleRemoveRow}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
          <Button
            type="button"
            variant="secondary"
            onClick={handleAddRow}
            disabled={isSaving || numbers.length >= MAX_CONTACT_OVERRIDE_NUMBERS}
            icon={<Plus className="size-4" aria-hidden="true" />}
            className="w-full sm:w-auto text-sm"
          >
            إضافة رقم جديد
          </Button>

          <Button
            type="button"
            variant="primary"
            isLoading={isSaving}
            loadingText="جاري الحفظ..."
            onClick={handleSave}
            icon={<Save className="size-4" aria-hidden="true" />}
            className="w-full sm:w-auto text-sm"
          >
            حفظ إعدادات التوجيه
          </Button>
        </div>

        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={
              feedback.type === "error"
                ? "flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs font-semibold text-foreground"
                : "flex items-center gap-2 rounded-xl border border-action/30 bg-action/10 px-3.5 py-2.5 text-xs font-semibold text-foreground"
            }
          >
            {feedback.type === "error" ? (
              <AlertCircle
                className="size-4 text-danger shrink-0"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="size-4 text-action shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
