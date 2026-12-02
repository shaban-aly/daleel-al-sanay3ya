"use client";

import { useActionState, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { getTurnstileSiteKey } from "@/lib/constants";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import { signInWithPasswordAction, signUpWithPasswordAction } from "../auth-actions";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import { getBlockedRoleErrorMessage, type TechAuthActionState } from "../types";
import { EmailAuthGateModal } from "./EmailAuthGateModal";
import { InAppBrowserAuthNotice } from "./InAppBrowserAuthNotice";
import { InAppBrowserEscapeModal } from "./InAppBrowserEscapeModal";
import { TechAuthGateView } from "./TechAuthGateView";
import { TechEmailAuthPanel } from "./TechEmailAuthPanel";

export interface TechAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialPendingEmail?: string;
  initialVerified?: boolean;
  initialMode?: "login" | "signup";
  initialMethod?: "email";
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
  initialMethod,
}: TechAuthFormProps) {
  const router = useRouter();
  const turnstileSiteKey = getTurnstileSiteKey();
  const { isInAppBrowser } = useInAppBrowser();
  const [showEscapeModal, setShowEscapeModal] = useState(false);
  const [showEmailGateModal, setShowEmailGateModal] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(() =>
    Boolean(initialError || initialPendingEmail || initialVerified || initialMethod === "email")
  );
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dismissedUrlError, setDismissedUrlError] = useState(false);
  const [smtpFallbackFromResend, setSmtpFallbackFromResend] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const loginTabRef = useRef<HTMLButtonElement>(null);
  const signupTabRef = useRef<HTMLButtonElement>(null);
  const fullNameInputRef = useRef<HTMLInputElement>(null);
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
    if (activeState.fieldErrors?.full_name) fullNameInputRef.current?.focus();
    else if (activeState.fieldErrors?.email) emailInputRef.current?.focus();
    else if (activeState.fieldErrors?.password) passwordInputRef.current?.focus();
  }, [activeState.fieldErrors]);

  const handleGoogleClick = () => {
    if (isInAppBrowser) setShowEscapeModal(true);
    else void signInWithGoogle();
  };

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

  useEffect(() => {
    if (hasActionFeedback) setShowEmailForm(true);
  }, [hasActionFeedback]);

  const urlErrorMessage =
    initialError && !dismissedUrlError && !hasActionFeedback && mode !== "signup"
      ? URL_ERROR_MAP[initialError]
      : undefined;
  const bannerError = activeState.error || googleError || urlErrorMessage;
  const showSmtpFallback = Boolean(activeState.smtpFallbackSuggested) || smtpFallbackFromResend;

  const resendEmail =
    activeState.pendingEmail ??
    (mode === "login" && initialError === "unconfirmed" && initialPendingEmail && !dismissedUrlError
      ? initialPendingEmail
      : undefined);

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground text-balance">
          {!showEmailForm || mode === "login" ? "دخول بوابة الصنايعية" : "إنشاء حساب صنايعي جديد"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          سجّل دخولك لرفع بياناتك وتوثيق البطاقة، متابعة ظهورك في الدليل، وإدارة اشتراكك.
        </p>
      </div>

      <InAppBrowserAuthNotice onOpenModal={() => setShowEscapeModal(true)} />

      {!showEmailForm ? (
        <TechAuthGateView
          onGoogleClick={handleGoogleClick}
          onEmailGateOpen={() => setShowEmailGateModal(true)}
          isGoogleLoading={isGoogleLoading}
        />
      ) : (
        <TechEmailAuthPanel
          mode={mode}
          nextPath={nextPath}
          fullName={fullName}
          email={email}
          onFullNameChange={setFullName}
          onEmailChange={setEmail}
          onBackToGoogle={() => setShowEmailForm(false)}
          onSwitchMode={switchMode}
          onTabKeyDown={handleTabKeyDown}
          loginTabRef={loginTabRef}
          signupTabRef={signupTabRef}
          fullNameInputRef={fullNameInputRef}
          emailInputRef={emailInputRef}
          passwordInputRef={passwordInputRef}
          loginAction={loginAction}
          signupAction={signupAction}
          activeState={activeState}
          isPending={isPending}
          isRedirecting={isRedirecting}
          showVerifiedBanner={Boolean(initialVerified && !hasActionFeedback)}
          bannerError={bannerError}
          showSmtpFallback={showSmtpFallback}
          resendEmail={resendEmail}
          onSmtpFallback={() => setSmtpFallbackFromResend(true)}
          turnstileSiteKey={turnstileSiteKey}
          onCaptchaTokenChange={setCaptchaToken}
          captchaResetKey={captchaResetKey}
        />
      )}

      <EmailAuthGateModal
        open={showEmailGateModal}
        onClose={() => setShowEmailGateModal(false)}
        isGoogleLoading={isGoogleLoading}
        onUseGoogle={() => {
          setShowEmailGateModal(false);
          handleGoogleClick();
        }}
        onConfirmEmail={() => {
          setShowEmailGateModal(false);
          setShowEmailForm(true);
        }}
      />

      <InAppBrowserEscapeModal open={showEscapeModal} onClose={() => setShowEscapeModal(false)} />
    </div>
  );
}
