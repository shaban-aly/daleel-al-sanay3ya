"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { getTurnstileSiteKey } from "@/lib/constants";
import { signIn, type AuthActionState } from "../actions";
import { TurnstileWidget } from "./TurnstileWidget";

export const LoginForm: React.FC = () => {
  const searchParams = useSearchParams();
  const unauthorizedError = searchParams.get("error") === "unauthorized";
  const turnstileSiteKey = getTurnstileSiteKey();
  const [captchaToken, setCaptchaToken] = React.useState("");
  const [captchaResetKey, setCaptchaResetKey] = React.useState(0);

  const [state, formAction, isPending] = React.useActionState<
    AuthActionState | null,
    FormData
  >(async (prevState, formData) => {
    if (captchaToken) formData.set("captchaToken", captchaToken);
    const res = await signIn(prevState, formData);
    setCaptchaToken("");
    setCaptchaResetKey((k) => k + 1);
    return res;
  }, null);

  const displayError =
    state?.error ||
    (unauthorizedError ? "تم إنهاء الجلسة لعدم وجود صلاحيات إدارة" : undefined);

  return (
    <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] p-6 md:p-8 max-w-md w-full">
      {/* الترويسة والشعار */}
      <div className="text-center mb-6 space-y-2">
        <div className="size-12 rounded-2xl bg-accent text-on-accent mx-auto flex items-center justify-center font-bold shadow-xs mb-3">
          <ShieldCheck className="size-7" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground">
          تسجيل دخول الإدارة
        </h1>
        <p className="text-sm text-muted-foreground font-normal">
          أدخل بيانات حسابك للوصول إلى لوحة التحكم
        </p>
      </div>

      {/* رسالة الخطأ أو التنبيه */}
      {displayError && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-danger/15 border border-danger text-foreground text-sm font-semibold flex items-start gap-2.5"
        >
          <AlertCircle className="size-5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{displayError}</span>
        </div>
      )}

      {/* نموذج تسجيل الدخول */}
      <form action={formAction} className="space-y-4">
        <Input
          label="البريد الإلكتروني"
          type="email"
          name="email"
          id="email"
          placeholder="admin@example.com"
          autoComplete="email"
          required
          dir="ltr"
          disabled={isPending}
        />

        <Input
          label="كلمة المرور"
          type="password"
          name="password"
          id="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          dir="ltr"
          disabled={isPending}
        />

        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onTokenChange={setCaptchaToken}
          resetKey={captchaResetKey}
          error={state?.fieldErrors?.captcha}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          loadingText="جاري تسجيل الدخول..."
          className="w-full mt-2"
        >
          تسجيل الدخول
        </Button>
      </form>
    </div>
  );
};
