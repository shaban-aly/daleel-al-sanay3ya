"use client";

import type { KeyboardEvent, RefObject } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { Button, Input } from "@/components/ui";
import type { TechAuthActionState } from "../types";
import { ResendConfirmationBox } from "./ResendConfirmationBox";
import { TechAuthFeedbackBanners } from "./TechAuthFeedbackBanners";
import { TurnstileWidget } from "./TurnstileWidget";

export interface TechEmailAuthPanelProps {
  mode: "login" | "signup";
  nextPath: string;
  fullName: string;
  email: string;
  onFullNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onBackToGoogle: () => void;
  onSwitchMode: (mode: "login" | "signup") => void;
  onTabKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  loginTabRef: RefObject<HTMLButtonElement | null>;
  signupTabRef: RefObject<HTMLButtonElement | null>;
  fullNameInputRef: RefObject<HTMLInputElement | null>;
  emailInputRef: RefObject<HTMLInputElement | null>;
  passwordInputRef: RefObject<HTMLInputElement | null>;
  loginAction: (payload: FormData) => void;
  signupAction: (payload: FormData) => void;
  activeState: TechAuthActionState;
  isPending: boolean;
  isRedirecting: boolean;
  showVerifiedBanner: boolean;
  bannerError?: string;
  showSmtpFallback: boolean;
  resendEmail?: string;
  onSmtpFallback: () => void;
  turnstileSiteKey: string;
  onCaptchaTokenChange: (token: string) => void;
  captchaResetKey: number;
}

export function TechEmailAuthPanel({
  mode,
  nextPath,
  fullName,
  email,
  onFullNameChange,
  onEmailChange,
  onBackToGoogle,
  onSwitchMode,
  onTabKeyDown,
  loginTabRef,
  signupTabRef,
  fullNameInputRef,
  emailInputRef,
  passwordInputRef,
  loginAction,
  signupAction,
  activeState,
  isPending,
  isRedirecting,
  showVerifiedBanner,
  bannerError,
  showSmtpFallback,
  resendEmail,
  onSmtpFallback,
  turnstileSiteKey,
  onCaptchaTokenChange,
  captchaResetKey,
}: TechEmailAuthPanelProps) {
  return (
    <>
      <button
        type="button"
        onClick={onBackToGoogle}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-accent-text hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
        <span>تغيير طريقة الدخول (استخدام Google)</span>
      </button>

      <div role="tablist" aria-label="نوع العملية" className="grid grid-cols-2 gap-1.5 rounded-xl bg-elevated p-1 border border-border">
        <button
          ref={loginTabRef}
          id="tech-tab-login"
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          aria-controls="tech-auth-panel"
          tabIndex={mode === "login" ? 0 : -1}
          onClick={() => onSwitchMode("login")}
          onKeyDown={onTabKeyDown}
          className={`min-h-11 rounded-lg px-2.5 text-sm font-bold transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            mode === "login" ? "bg-accent text-on-accent shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          تسجيل دخول
        </button>
        <button
          ref={signupTabRef}
          id="tech-tab-signup"
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          aria-controls="tech-auth-panel"
          tabIndex={mode === "signup" ? 0 : -1}
          onClick={() => onSwitchMode("signup")}
          onKeyDown={onTabKeyDown}
          className={`min-h-11 rounded-lg px-2.5 text-sm font-bold transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            mode === "signup" ? "bg-accent text-on-accent shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          حساب جديد
        </button>
      </div>

      <TechAuthFeedbackBanners
        showVerifiedBanner={showVerifiedBanner}
        bannerError={bannerError}
        showSmtpFallback={showSmtpFallback}
        successMessage={activeState.success}
      />

      {resendEmail && (
        <ResendConfirmationBox
          key={resendEmail}
          email={resendEmail}
          initialCooldownSeconds={mode === "signup" ? 60 : 0}
          onSmtpFallback={onSmtpFallback}
        />
      )}

      <div
        id="tech-auth-panel"
        role="tabpanel"
        aria-labelledby={mode === "login" ? "tech-tab-login" : "tech-tab-signup"}
      >
        <form action={mode === "login" ? loginAction : signupAction} className="space-y-4" noValidate>
          <input type="hidden" name="next" value={nextPath} />

          {mode === "signup" && (
            <Input
              ref={fullNameInputRef}
              name="full_name"
              type="text"
              label="الاسم الكامل"
              value={fullName}
              onChange={(e) => onFullNameChange(e.target.value)}
              placeholder="مثال: أحمد محمد علي"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              icon={<User className="size-4" />}
              error={activeState.fieldErrors?.full_name}
            />
          )}

          <Input
            ref={emailInputRef}
            name="email"
            type="email"
            dir="ltr"
            label="البريد الإلكتروني"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="name@example.com"
            required
            autoComplete="email"
            icon={<Mail className="size-4" />}
            error={activeState.fieldErrors?.email}
          />

          <Input
            ref={passwordInputRef}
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
                className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-semibold text-accent-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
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
            loadingText="جاري التنفيذ…"
            className="w-full"
          >
            {mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}
          </Button>
        </form>
      </div>
    </>
  );
}
