"use client";

import { Mail } from "lucide-react";
import { Button } from "@/components/ui";

export interface TechAuthGateViewProps {
  onGoogleClick: () => void;
  onEmailGateOpen: () => void;
  isGoogleLoading: boolean;
}

export function TechAuthGateView({
  onGoogleClick,
  onEmailGateOpen,
  isGoogleLoading,
}: TechAuthGateViewProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2 text-center">
        <Button
          type="button"
          variant="primary"
          onClick={onGoogleClick}
          isLoading={isGoogleLoading}
          loadingText="جاري التحويل…"
          className="w-full"
        >
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>الدخول السريع بحساب Google</span>
        </Button>
        <p className="text-xs text-muted-foreground leading-relaxed">
          أسرع طريقة — بدون خطوة تأكيد البريد الإلكتروني
        </p>
      </div>

      <div className="relative flex items-center justify-center">
        <span className="w-full border-t border-border" />
        <span className="bg-card px-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">
          أو
        </span>
        <span className="w-full border-t border-border" />
      </div>

      <Button
        type="button"
        variant="secondary"
        onClick={onEmailGateOpen}
        icon={<Mail className="size-4" />}
        className="w-full"
      >
        التسجيل أو الدخول بالبريد الإلكتروني
      </Button>
    </div>
  );
}
