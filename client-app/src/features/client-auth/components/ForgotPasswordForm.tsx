"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { requestPasswordResetAction } from "../recovery-actions";
import type { ClientAuthActionState } from "../types";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";

const initialState: ClientAuthActionState = {};
const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();

export function ForgotPasswordForm() {
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [state, formAction, isPending] = useActionState(
    async (prev: ClientAuthActionState, formData: FormData) => {
      if (captchaToken) formData.set("captchaToken", captchaToken);
      const res = await requestPasswordResetAction(prev, formData);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      return res;
    },
    initialState
  );
  const emailValue = state.fieldValues?.email ?? "";

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          استعادة كلمة المرور
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action" aria-hidden="true" />
          <span>{state.success}</span>
        </div>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <Input
          key={`email-${emailValue}`}
          name="email"
          type="email"
          dir="ltr"
          label="البريد الإلكتروني"
          defaultValue={emailValue}
          placeholder="name@example.com"
          required
          autoComplete="email"
          icon={<Mail className="size-4" />}
          error={state.fieldErrors?.email}
        />

        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          onTokenChange={setCaptchaToken}
          resetKey={captchaResetKey}
          error={state.fieldErrors?.captcha}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          loadingText="جاري الإرسال..."
          className="w-full"
        >
          إرسال رابط الاستعادة
        </Button>
      </form>

      <div className="text-center pt-1">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          <span>العودة لتسجيل الدخول</span>
        </Link>
      </div>
    </div>
  );
}
