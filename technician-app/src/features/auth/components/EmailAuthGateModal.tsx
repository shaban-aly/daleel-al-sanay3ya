"use client";

import { Mail } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export interface EmailAuthGateModalProps {
  open: boolean;
  onClose: () => void;
  onUseGoogle: () => void;
  onConfirmEmail: () => void;
  isGoogleLoading?: boolean;
}

export function EmailAuthGateModal({
  open,
  onClose,
  onUseGoogle,
  onConfirmEmail,
  isGoogleLoading = false,
}: EmailAuthGateModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="تنبيه قبل التسجيل بالبريد الإلكتروني"
    >
      <div className="space-y-4 text-start">
        <p className="text-sm text-muted-foreground leading-relaxed">
          لإنشاء حساب جديد بالبريد، ستحتاج لفتح صندوق الرسائل والضغط على رابط
          التأكيد لتفعيل حسابك. يمكنك تخطي هذه الخطوة والدخول فوراً بحساب
          Google.
        </p>

        <div className="flex flex-col gap-2.5 pt-1">
          <Button
            type="button"
            variant="primary"
            onClick={onUseGoogle}
            isLoading={isGoogleLoading}
            loadingText="جاري التحويل…"
            className="w-full"
          >
            الدخول بحساب Google (بدون تأكيد)
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={onConfirmEmail}
            icon={<Mail className="size-4" />}
            className="w-full"
          >
            نعم، متابعة بالبريد الإلكتروني
          </Button>
        </div>
      </div>
    </Modal>
  );
}
