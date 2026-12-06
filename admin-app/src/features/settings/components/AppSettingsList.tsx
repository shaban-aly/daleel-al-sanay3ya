"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2, AlertCircle } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { updateAppSettingAction } from "../actions";
import type { AppSettingRow, SettingGroupName } from "../types";
import {
  CONTACT_OVERRIDE_ENABLED_KEY,
  CONTACT_OVERRIDE_NUMBERS_KEY,
} from "../utils";

export interface AppSettingsListProps {
  settings: AppSettingRow[];
}

const GROUP_LABELS: Record<SettingGroupName, string> = {
  contact: "التواصل",
  payment: "الدفع",
  subscriptions: "الاشتراكات",
  general: "عام",
};

const GROUP_ORDER: SettingGroupName[] = [
  "contact",
  "payment",
  "subscriptions",
  "general",
];

interface SettingRowItemProps {
  setting: AppSettingRow;
}

const SettingRowItem: React.FC<SettingRowItemProps> = ({ setting }) => {
  const router = useRouter();
  const initialValue: string | boolean =
    setting.value_type === "boolean"
      ? Boolean(setting.value)
      : String(setting.value ?? "");
  const [draftValue, setDraftValue] = React.useState<string | boolean | null>(
    null
  );
  const value = draftValue ?? initialValue;
  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSave = async () => {
    setFeedback(null);
    setIsSaving(true);
    try {
      const payloadValue =
        setting.value_type === "boolean"
          ? Boolean(value)
          : setting.value_type === "number"
            ? Number(value)
            : String(value);

      const result = await updateAppSettingAction({
        key: setting.key,
        value: payloadValue,
        value_type: setting.value_type,
      });

      if (!result.success) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      setDraftValue(null);
      setFeedback({ type: "success", text: "تم الحفظ بنجاح." });
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const isLtrInput =
    setting.value_type === "phone" || setting.value_type === "number";

  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 border-b border-border last:border-b-0">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-bold text-foreground">
              {setting.label_ar}
            </h4>
            <span
              dir="ltr"
              className="text-xs text-muted-foreground bg-elevated border border-border rounded px-1.5 py-0.5"
            >
              {setting.key}
            </span>
          </div>
          {setting.description_ar && (
            <p className="text-xs text-muted-foreground mt-1">
              {setting.description_ar}
            </p>
          )}
        </div>

        <div className="flex items-start gap-2.5 w-full lg:w-auto lg:min-w-[340px]">
          {setting.value_type === "boolean" ? (
            <label className="flex-1 flex items-center gap-2.5 min-h-12 px-3 rounded-xl border border-border-strong bg-elevated cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(value)}
                onChange={(e) => setDraftValue(e.target.checked)}
                disabled={isSaving}
                className="size-4 accent-accent rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-foreground">
                {Boolean(value) ? "مفعّل" : "معطّل"}
              </span>
            </label>
          ) : (
            <div className="flex-1">
              <Input
                type={
                  setting.value_type === "phone"
                    ? "tel"
                    : setting.value_type === "number"
                      ? "number"
                      : "text"
                }
                dir={isLtrInput ? "ltr" : undefined}
                value={String(value)}
                onChange={(e) => setDraftValue(e.target.value)}
                disabled={isSaving}
                className={isLtrInput ? "tabular-nums" : undefined}
              />
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            isLoading={isSaving}
            loadingText="حفظ..."
            icon={<Save className="size-4" aria-hidden="true" />}
            onClick={handleSave}
            className="shrink-0"
          >
            حفظ
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "flex items-center gap-2 text-xs font-medium text-danger"
              : "flex items-center gap-2 text-xs font-medium text-action"
          }
        >
          {feedback.type === "error" ? (
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};

export const AppSettingsList: React.FC<AppSettingsListProps> = ({
  settings,
}) => {
  const visibleSettings = settings.filter(
    (item) =>
      item.key !== CONTACT_OVERRIDE_ENABLED_KEY &&
      item.key !== CONTACT_OVERRIDE_NUMBERS_KEY
  );

  if (visibleSettings.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          لا توجد إعدادات منصة مسجلة حالياً.
        </CardContent>
      </Card>
    );
  }

  const grouped = GROUP_ORDER.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    items: visibleSettings.filter((item) => item.group_name === group),
  })).filter((entry) => entry.items.length > 0);

  return (
    <div className="space-y-5">
      {grouped.map(({ group, label, items }) => (
        <Card key={group}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{label}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {items.map((setting) => (
              <SettingRowItem key={setting.key} setting={setting} />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
