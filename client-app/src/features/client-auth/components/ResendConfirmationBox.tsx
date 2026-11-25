"use client";

import { useState, useTransition } from "react";
import {
  MailCheck,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui";
import { resendConfirmationEmailAction } from "../actions";

export interface ResendConfirmationBoxProps {
  email: string;
  nextPath?: string;
}

function buildGmailConfirmationUrl(email: string): string {
  const searchQuery =
    'in:anywhere ("Confirm Your Signup" OR "Confirm Your Email" OR "تأكيد" OR "دليل الصنايعية")';
  return `https://mail.google.com/mail/?authuser=${encodeURIComponent(
    email
  )}#search/${encodeURIComponent(searchQuery)}`;
}

export function ResendConfirmationBox({
  email,
  nextPath = "/",
}: ResendConfirmationBoxProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});

  const handleResend = () => {
    setFeedback({});
    startTransition(async () => {
      const result = await resendConfirmationEmailAction(email, nextPath);
      setFeedback(result);
    });
  };

  return (
    <div className="rounded-xl border border-border bg-elevated p-3.5 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="text-xs text-muted-foreground leading-relaxed">
          <span>لم تصلك رسالة التأكيد على </span>
          <span dir="ltr" className="font-semibold text-foreground">
            {email}
          </span>
          <span>؟</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleResend}
            isLoading={isPending}
            loadingText="جاري الإرسال..."
            icon={<MailCheck className="size-4" />}
            className="min-h-10 px-3.5 py-2 text-xs sm:text-sm shrink-0"
          >
            إعادة إرسال رابط التأكيد
          </Button>
          <a
            href={buildGmailConfirmationUrl(email)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs sm:text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 shrink-0"
          >
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            <span>
              فتح <span dir="ltr">Gmail</span>
            </span>
          </a>
        </div>
      </div>

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-2.5 text-xs font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-action/40 bg-action/15 p-2.5 text-xs font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action"
            aria-hidden="true"
          />
          <span>{feedback.success}</span>
        </div>
      )}
    </div>
  );
}
