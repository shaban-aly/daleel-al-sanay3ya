"use client";

import { useActionState, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, AlertCircle, CheckCircle2, Sparkles } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { signInWithPasswordAction, signUpWithPasswordAction } from "../actions";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import { getBlockedRoleErrorMessage, type TechAuthActionState } from "../types";
import { ResendConfirmationBox } from "./ResendConfirmationBox";

export interface TechAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialVerified?: boolean;
  initialMode?: "login" | "signup";
}

const initialState: TechAuthActionState = {};
const URL_ERROR_MAP: Record<string, string> = {
  auth_failed: "تعذر إتمام تسجيل الدخول. يرجى المحاولة مرة أخرى.",
  invalid_link: "رابط التأكيد غير صالح أو منتهي الصلاحية.",
  unconfirmed: "يرجى تأكيد بريدك الإلكتروني أولاً قبل المتابعة.",
  wrong_role_admin: getBlockedRoleErrorMessage("admin"),
  wrong_role_client: getBlockedRoleErrorMessage("client"),
};

export function TechAuthForm({
  nextPath = "/dashboard",
  initialError,
  initialVerified = false,
  initialMode = "login",
}: TechAuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [dismissedUrlError, setDismissedUrlError] = useState(false);
  const [smtpFallbackFromResend, setSmtpFallbackFromResend] = useState(false);
  const loginTabRef = useRef<HTMLButtonElement>(null);
  const signupTabRef = useRef<HTMLButtonElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [loginState, loginAction, isLoginPending] = useActionState(signInWithPasswordAction, initialState);
  const [signupState, signupAction, isSignupPending] = useActionState(signUpWithPasswordAction, initialState);
  const { signInWithGoogle, isLoading: isGoogleLoading, error: googleError } = useGoogleSignIn(nextPath);

  const activeState = mode === "login" ? loginState : signupState;
  const isPending = mode === "login" ? isLoginPending : isSignupPending;
  const redirectTarget = loginState.redirectTo || signupState.redirectTo;
  const isRedirecting = Boolean(redirectTarget);

  useEffect(() => {
    if (!redirectTarget) return;
    router.replace(redirectTarget);
    router.refresh();
  }, [redirectTarget, router]);

  useEffect(() => {
    if (activeState.fieldErrors?.email) emailInputRef.current?.focus();
    else if (activeState.fieldErrors?.password) passwordInputRef.current?.focus();
  }, [activeState.fieldErrors]);

  const switchMode = (nextMode: "login" | "signup") => {
    setMode(nextMode);
    if (nextMode === "signup") setDismissedUrlError(true);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    let nextMode: "login" | "signup" | null = null;
    if (e.key === "ArrowLeft" || e.key === "End") nextMode = "signup";
    else if (e.key === "ArrowRight" || e.key === "Home") nextMode = "login";
    if (!nextMode) return;
    e.preventDefault();
    switchMode(nextMode);
    (nextMode === "login" ? loginTabRef : signupTabRef).current?.focus();
  };

  const hasActionFeedback = Boolean(
    loginState.error || loginState.fieldErrors || loginState.success || loginState.needsEmailConfirmation ||
      signupState.error || signupState.fieldErrors || signupState.success || signupState.needsEmailConfirmation || googleError
  );
  const urlErrorMessage =
    initialError && !dismissedUrlError && !hasActionFeedback && mode !== "signup"
      ? URL_ERROR_MAP[initialError]
      : undefined;
  const bannerError = activeState.error || googleError || urlErrorMessage;
  const showSmtpFallback = Boolean(activeState.smtpFallbackSuggested) || smtpFallbackFromResend;

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground text-balance">
          {mode === "login" ? "دخول بوابة الصنايعية" : "إنشاء حساب صنايعي جديد"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          سجّل دخولك لرفع بياناتك وتوثيق البطاقة، متابعة ظهورك في الدليل، وإدارة اشتراكك.
        </p>
      </div>

      <Button
        type="button"
        variant="secondary"
        onClick={signInWithGoogle}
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
        <span>المتابعة بحساب جوجل</span>
      </Button>

      <div className="relative flex items-center justify-center">
        <span className="w-full border-t border-border" />
        <span className="bg-card px-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">
          أو بالبريد الإلكتروني
        </span>
        <span className="w-full border-t border-border" />
      </div>

      <div role="tablist" aria-label="نوع العملية" className="grid grid-cols-2 gap-1.5 rounded-xl bg-elevated p-1 border border-border">
        <button
          ref={loginTabRef}
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          tabIndex={mode === "login" ? 0 : -1}
          onClick={() => switchMode("login")}
          onKeyDown={handleTabKeyDown}
          className={`min-h-11 rounded-lg px-2.5 text-sm font-bold transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            mode === "login" ? "bg-accent text-on-accent shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          تسجيل دخول
        </button>
        <button
          ref={signupTabRef}
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          tabIndex={mode === "signup" ? 0 : -1}
          onClick={() => switchMode("signup")}
          onKeyDown={handleTabKeyDown}
          className={`min-h-11 rounded-lg px-2.5 text-sm font-bold transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            mode === "signup" ? "bg-accent text-on-accent shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          حساب جديد
        </button>
      </div>

      {initialVerified && !hasActionFeedback && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground">
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action-text" aria-hidden="true" />
          <span>تم تأكيد بريدك الإلكتروني بنجاح. يمكنك المتابعة الآن.</span>
        </div>
      )}

      {bannerError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger-text">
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

      {activeState.success && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground">
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action-text" aria-hidden="true" />
          <span>{activeState.success}</span>
        </div>
      )}

      {activeState.pendingEmail && (
        <ResendConfirmationBox
          key={activeState.pendingEmail}
          email={activeState.pendingEmail}
          initialCooldownSeconds={mode === "signup" ? 60 : 0}
          onSmtpFallback={() => setSmtpFallbackFromResend(true)}
        />
      )}

      <form action={mode === "login" ? loginAction : signupAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={nextPath} />

        <Input
          ref={emailInputRef}
          name="email"
          type="email"
          dir="ltr"
          label="البريد الإلكتروني"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
  );
}
