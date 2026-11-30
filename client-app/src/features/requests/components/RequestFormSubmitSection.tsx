"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";

interface RequestFormSubmitSectionProps {
  turnstileSiteKey: string;
  captchaToken: string;
  captchaResetKey: number;
  captchaError: string | null;
  isSubmitting: boolean;
  onCaptchaTokenChange: (token: string) => void;
}

export function RequestFormSubmitSection({
  turnstileSiteKey,
  captchaResetKey,
  captchaError,
  isSubmitting,
  onCaptchaTokenChange,
}: RequestFormSubmitSectionProps) {
  return (
    <>
      {turnstileSiteKey && (
        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onTokenChange={onCaptchaTokenChange}
          resetKey={captchaResetKey}
          error={captchaError || undefined}
        />
      )}

      <Button
        type="submit"
        variant="primary"
        isLoading={isSubmitting}
        loadingText="جاري تسجيل الطلب..."
        className="w-full"
        icon={<Send className="size-4" strokeWidth={2} />}
      >
        إرسال طلب الفني
      </Button>
    </>
  );
}
