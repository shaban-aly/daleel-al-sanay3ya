"use client";

import { AlertCircle, CheckCircle2, Sparkles } from "lucide-react";

export interface TechAuthFeedbackBannersProps {
  showVerifiedBanner: boolean;
  bannerError?: string;
  showSmtpFallback: boolean;
  successMessage?: string;
}

export function TechAuthFeedbackBanners({
  showVerifiedBanner,
  bannerError,
  showSmtpFallback,
  successMessage,
}: TechAuthFeedbackBannersProps) {
  return (
    <>
      {showVerifiedBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action-text" aria-hidden="true" />
          <span>تم تأكيد بريدك الإلكتروني بنجاح. يمكنك المتابعة الآن.</span>
        </div>
      )}

      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger-text"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      {showSmtpFallback && (
        <div className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-foreground leading-relaxed">
          <div className="flex items-center gap-2 font-bold">
            <Sparkles className="size-4 text-warning-text shrink-0" aria-hidden="true" />
            <span>بديل أسرع: الدخول الفوري بحساب جوجل</span>
          </div>
          <p className="text-muted-foreground">
            إذا تأخر وصول رسالة البريد الإلكتروني، يمكنك الدخول فوراً بدون انتظار عبر زر «المتابعة بحساب جوجل» بالأعلى.
          </p>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action-text" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}
    </>
  );
}
