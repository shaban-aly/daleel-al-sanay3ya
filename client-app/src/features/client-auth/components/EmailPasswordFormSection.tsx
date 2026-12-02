"use client";

import Link from "next/link";
import { Lock, Mail, User, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";
import type { ClientAuthActionState } from "../types";
import { ResendConfirmationBox } from "./ResendConfirmationBox";

export interface EmailPasswordFormSectionProps {
  mode: "login" | "signup";
  onModeChange: (mode: "login" | "signup") => void;
  nextPath: string;
  activeState: ClientAuthActionState;
  signupState: ClientAuthActionState;
  loginAction: (formData: FormData) => void;
  signupAction: (formData: FormData) => void;
  isPending: boolean;
  isRedirecting: boolean;
  bannerError?: string;
  turnstileSiteKey: string;
  onCaptchaTokenChange: (token: string) => void;
  captchaResetKey: number;
}

export function EmailPasswordFormSection({
  mode,
  onModeChange,
  nextPath,
  activeState,
  signupState,
  loginAction,
  signupAction,
  isPending,
  isRedirecting,
  bannerError,
  turnstileSiteKey,
  onCaptchaTokenChange,
  captchaResetKey,
}: EmailPasswordFormSectionProps) {
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="نوع العملية"
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-elevated p-1 border border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => onModeChange("login")}
          className={`min-h-10 rounded-lg text-sm font-bold transition-all cursor-pointer ${
            mode === "login"
              ? "bg-accent text-on-accent shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          تسجيل دخول
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => onModeChange("signup")}
          className={`min-h-10 rounded-lg text-sm font-bold transition-all cursor-pointer ${
            mode === "signup"
              ? "bg-accent text-on-accent shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          حساب جديد
        </button>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      {activeState.success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action" aria-hidden="true" />
          <span>{activeState.success}</span>
        </div>
      )}

      {activeState.pendingEmail && (
        <ResendConfirmationBox
          key={activeState.pendingEmail}
          email={activeState.pendingEmail}
          nextPath={nextPath}
        />
      )}

      <form
        action={mode === "login" ? loginAction : signupAction}
        className="space-y-4"
        noValidate
      >
        <input type="hidden" name="next" value={nextPath} />

        {mode === "signup" && (
          <Input
            key={`full_name-${signupState.fieldValues?.full_name ?? ""}`}
            name="full_name"
            type="text"
            label="الاسم الكامل"
            defaultValue={signupState.fieldValues?.full_name ?? ""}
            placeholder="مثال: أحمد محمود"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            icon={<User className="size-4" />}
            error={signupState.fieldErrors?.full_name}
          />
        )}

        <Input
          key={`email-${mode}-${activeState.fieldValues?.email ?? ""}`}
          name="email"
          type="email"
          dir="ltr"
          label="البريد الإلكتروني"
          defaultValue={activeState.fieldValues?.email ?? ""}
          placeholder="name@example.com"
          required
          autoComplete="email"
          icon={<Mail className="size-4" />}
          error={activeState.fieldErrors?.email}
        />

        <Input
          name="password"
          type="password"
          dir="ltr"
          label="كلمة المرور"
          placeholder="••••••••"
          required
          minLength={6}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          icon={<Lock className="size-4" />}
          error={activeState.fieldErrors?.password}
        />

        {mode === "login" && (
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-accent hover:underline"
            >
              نسيت كلمة المرور؟
            </Link>
          </div>
        )}

        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onTokenChange={onCaptchaTokenChange}
          resetKey={captchaResetKey}
          error={activeState.fieldErrors?.captcha}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending || isRedirecting}
          loadingText="جاري التنفيذ..."
          className="w-full"
        >
          {mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}
        </Button>
      </form>
    </div>
  );
}
