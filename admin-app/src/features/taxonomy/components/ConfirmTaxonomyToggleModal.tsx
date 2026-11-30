"use client";

import * as React from "react";
import { AlertTriangle, Power } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export interface ConfirmTaxonomyToggleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
  kind: "category" | "area";
  itemName: string;
  techniciansCount: number;
}

export const ConfirmTaxonomyToggleModal: React.FC<
  ConfirmTaxonomyToggleModalProps
> = ({
  isOpen,
  onClose,
  onConfirm,
  isPending,
  kind,
  itemName,
  techniciansCount,
}) => {
  const kindLabel = kind === "category" ? "المهنة" : "المنطقة";

  return (
    <Modal
      isOpen={isOpen}
      onClose={isPending ? () => {} : onClose}
      closeOnBackdropClick={false}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2 text-foreground">
          <AlertTriangle
            className="size-5 shrink-0 text-danger"
            aria-hidden="true"
          />
          <span>تأكيد تعطيل {kindLabel}</span>
        </div>
      }
      description={`تأكيد تعطيل ${kindLabel} المرتبطة بصنايعية في الدليل`}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={onConfirm}
            isLoading={isPending}
            loadingText="جاري التعطيل…"
            icon={<Power className="size-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            تأكيد التعطيل
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-sm leading-relaxed">
        <div className="rounded-xl bg-warning/15 border border-warning/30 p-3.5 text-foreground space-y-1.5">
          <p className="font-bold">
            هل أنت متأكد من تعطيل {kindLabel} «{itemName}»؟
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            يرتبط بهذه {kindLabel} حالياً{" "}
            <strong dir="ltr" className="tabular-nums text-foreground">
              {techniciansCount}
            </strong>{" "}
            صنايعي. سيؤدي التعطيل إلى إخفاء جميع الصنايعية المرتبطين بها من
            الدليل العام فوراً، كما سيمنع استقبال طلبات فنيين جديدة لهذه{" "}
            {kindLabel}.
          </p>
        </div>
      </div>
    </Modal>
  );
};
