"use client";

import { useActionState, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { getTurnstileSiteKey } from "@/lib/constants";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import { signInWithPasswordAction, signUpWithPasswordAction } from "../auth-actions";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import { getBlockedRoleErrorMessage, type TechAuthActionState } from "../types";
import { InAppBrowserAuthNotice } from "./InAppBrowserAuthNotice";
import { InAppBrowserEscapeModal } from "./InAppBrowserEscapeModal";
import { ResendConfirmationBox } from "./ResendConfirmationBox";
import { TechAuthFeedbackBanners } from "./TechAuthFeedbackBanners";
import { TurnstileWidget } from "./TurnstileWidget";

export interface TechAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialPendingEmail?: string;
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
  initialPendingEmail,
  initialVerified = false,
  initialMode = "login",
}: TechAuthFormProps) {
  const router = useRouter();
  const turnstileSiteKey = getTurnstileSiteKey();
  const { isInAppBrowser } = useInAppBrowser();
  const [showEscapeModal, setShowEscapeModal] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [dismissedUrlError, setDismissedUrlError] = useState(false);
  const [smtpFallbackFromResend, setSmtpFallbackFromResend] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const loginTabRef = useRef<HTMLButtonElement>(null);
  const signupTabRef = useRef<HTMLButtonElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [loginState, loginAction, isLoginPending] = useActionState(
    async (prev: TechAuthActionState, formData: FormData) => {
      if (captchaToken) formData.set("captchaToken", captchaToken);
      const res = await signInWithPasswordAction(prev, formData);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      return res;
    },
    initialState
  );
  const [signupState, signupAction, isSignupPending] = useActionState(
    async (prev: TechAuthActionState, formData: FormData) => {
      if (captchaToken) formData.set("captchaToken", captchaToken);
      const res = await signUpWithPasswordAction(prev, formData);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      return res;
    },
    initialState
  );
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

      <InAppBrowserAuthNotice onOpenModal={() => setShowEscapeModal(true)} />

      <Button
        type="button"
        variant="secondary"
        onClick={() => (isInAppBrowser ? setShowEscapeModal(true) : void signInWithGoogle())}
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
          id="tech-tab-login"
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          aria-controls="tech-auth-panel"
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
          id="tech-tab-signup"
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          aria-controls="tech-auth-panel"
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

      <TechAuthFeedbackBanners
        showVerifiedBanner={Boolean(initialVerified && !hasActionFeedback)}
        bannerError={bannerError}
        showSmtpFallback={showSmtpFallback}
        successMessage={activeState.success}
      />

      {(activeState.pendingEmail ||
        (mode === "login" &&
          initialError === "unconfirmed" &&
          initialPendingEmail &&
          !dismissedUrlError)) && (
        <ResendConfirmationBox
          key={activeState.pendingEmail ?? initialPendingEmail!}
          email={activeState.pendingEmail ?? initialPendingEmail!}
          initialCooldownSeconds={mode === "signup" ? 60 : 0}
          onSmtpFallback={() => setSmtpFallbackFromResend(true)}
        />
      )}

      <div
        id="tech-auth-panel"
        role="tabpanel"
        aria-labelledby={mode === "login" ? "tech-tab-login" : "tech-tab-signup"}
      >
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

        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onTokenChange={setCaptchaToken}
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

      <InAppBrowserEscapeModal open={showEscapeModal} onClose={() => setShowEscapeModal(false)} />
    </div>
  );
}
