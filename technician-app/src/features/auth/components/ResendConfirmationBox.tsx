"use client";

import { useEffect, useState, useTransition } from "react";
import { MailCheck, AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui";
import { getTurnstileSiteKey } from "@/lib/constants";
import { resendConfirmationEmailAction } from "../recovery-actions";
import { TurnstileWidget } from "./TurnstileWidget";

export interface ResendConfirmationBoxProps {
  email: string;
  initialCooldownSeconds?: number;
  onSmtpFallback?: () => void;
}

const COOLDOWN_SECONDS = 60;
const GMAIL_SEARCH_QUERY =
  'in:anywhere ("Confirm Your Signup" OR "Confirm Your Email" OR "تأكيد" OR "دليل الصنايعية")';

function resolveWebmailProvider(
  email: string
): { label: string; url: string } | null {
  const domain = email.trim().toLowerCase().split("@")[1] || "";

  if (domain === "gmail.com" || domain === "googlemail.com") {
    return {
      label: "Gmail",
      url: `https://mail.google.com/mail/?authuser=${encodeURIComponent(email)}#search/${encodeURIComponent(GMAIL_SEARCH_QUERY)}`,
    };
  }
  if (/^(outlook|hotmail|live)\.|^(outlook|hotmail|live|msn)\.com$/.test(domain)) {
    return { label: "Outlook", url: "https://outlook.live.com/mail/" };
  }
  if (/^yahoo\.|^ymail\.com$/.test(domain)) {
    return { label: "Yahoo", url: "https://mail.yahoo.com/" };
  }
  return null;
}

export function ResendConfirmationBox({
  email,
  initialCooldownSeconds = COOLDOWN_SECONDS,
  onSmtpFallback,
}: ResendConfirmationBoxProps) {
  const turnstileSiteKey = getTurnstileSiteKey();
  const [isPending, startTransition] = useTransition();
  const [cooldown, setCooldown] = useState(initialCooldownSeconds);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [captchaError, setCaptchaError] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const webmailProvider = resolveWebmailProvider(email);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = () => {
    if (cooldown > 0 || isPending) return;
    setFeedback({});
    setCaptchaError(undefined);
    if (turnstileSiteKey && !captchaToken) {
      setCaptchaError("يرجى إتمام التحقق الأمني أولاً.");
      return;
    }
    startTransition(async () => {
      const result = await resendConfirmationEmailAction(email, captchaToken);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      setFeedback({ error: result.error, success: result.success });
      if (result.success || result.smtpFallbackSuggested) {
        setCooldown(COOLDOWN_SECONDS);
      }
      if (result.smtpFallbackSuggested && onSmtpFallback) {
        onSmtpFallback();
      }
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
            disabled={cooldown > 0}
            isLoading={isPending}
            loadingText="جاري الإرسال…"
            icon={<MailCheck className="size-4" />}
            className="min-h-11 px-3.5 py-2 text-xs sm:text-sm shrink-0"
          >
            {cooldown > 0 ? (
              <span>
                إعادة الإرسال بعد{" "}
                <span dir="ltr" className="tabular-nums">
                  {cooldown}
                </span>
                ث
              </span>
            ) : (
              "إعادة إرسال رابط التأكيد"
            )}
          </Button>

          {webmailProvider && (
            <a
              href={webmailProvider.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs sm:text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
              <span>
                فتح <span dir="ltr">{webmailProvider.label}</span>
              </span>
            </a>
          )}
        </div>
      </div>

      {turnstileSiteKey && (
        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onTokenChange={(nextToken) => {
            setCaptchaToken(nextToken);
            if (nextToken) setCaptchaError(undefined);
          }}
          resetKey={captchaResetKey}
          error={captchaError}
        />
      )}

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-2.5 text-xs font-semibold text-danger-text"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-lg border border-action/40 bg-action/15 p-2.5 text-xs font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action-text"
            aria-hidden="true"
          />
          <span>{feedback.success}</span>
        </div>
      )}
    </div>
  );
}
