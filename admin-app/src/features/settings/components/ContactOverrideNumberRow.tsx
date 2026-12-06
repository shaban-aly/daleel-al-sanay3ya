"use client";

import * as React from "react";
import { Phone, Trash2 } from "lucide-react";
import { Input } from "@/components/ui";

export interface ContactOverrideNumberRowProps {
  index: number;
  value: string;
  isSaving: boolean;
  isDeleteDisabled: boolean;
  deleteTitle: string;
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
}

export const ContactOverrideNumberRow: React.FC<
  ContactOverrideNumberRowProps
> = ({
  index,
  value,
  isSaving,
  isDeleteDisabled,
  deleteTitle,
  onChange,
  onRemove,
}) => {
  const label =
    index === 0 ? "الرقم الأساسي (1)" : `رقم إضافي (${index + 1})`;

  return (
    <div className="flex items-end gap-2.5">
      <div className="flex-1 min-w-0">
        <Input
          type="tel"
          dir="ltr"
          label={label}
          placeholder="01012345678"
          value={value}
          onChange={(e) => onChange(index, e.target.value)}
          disabled={isSaving}
          icon={<Phone className="size-4" aria-hidden="true" />}
          className="tabular-nums font-mono"
        />
      </div>

      <button
        type="button"
        onClick={() => onRemove(index)}
        disabled={isSaving || isDeleteDisabled}
        aria-label={`${deleteTitle} (${label})`}
        title={deleteTitle}
        className="min-h-12 min-w-12 shrink-0 inline-flex items-center justify-center rounded-xl border border-border-strong bg-elevated text-danger hover:bg-danger/10 hover:border-danger/40 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Trash2 className="size-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
};
