"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui";
import {
  signInWithPasswordAction,
  signUpWithPasswordAction,
} from "../auth-actions";
import { useClientSession } from "../hooks/useClientSession";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "../types";
import { EmailAuthGateModal } from "./EmailAuthGateModal";
import { EmailPasswordFormSection } from "./EmailPasswordFormSection";
import { GoogleAuthButtonSection } from "./GoogleAuthButtonSection";

export interface ClientAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialMode?: "login" | "signup";
  initialMethod?: "google" | "email";
}

const initialState: ClientAuthActionState = {};
const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();

const URL_ERROR_MAP: Record<string, string> = {
  restricted: "تم تقييد أو حذف هذا الحساب من قِبل الإدارة ولا يمكن تسجيل الدخول.",
  auth_failed: "تعذر إتمام تسجيل الدخول. يرجى المحاولة مرة أخرى.",
  invalid_link: "رابط التأكيد غير صالح أو منتهي الصلاحية.",
  unconfirmed: "يرجى تأكيد بريدك الإلكتروني أولاً قبل المتابعة.",
  wrong_role_admin: getBlockedRoleErrorMessage("admin"),
  wrong_role_technician: getBlockedRoleErrorMessage("technician"),
};

export function ClientAuthForm({
  nextPath = "/",
  initialError,
  initialMode = "login",
  initialMethod,
}: ClientAuthFormProps) {
  const router = useRouter();
  const { refresh } = useClientSession();
  const { signInWithGoogle, isLoading: isModalGoogleLoading } =
    useGoogleSignIn(nextPath);
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [showEmailForm, setShowEmailForm] = useState<boolean>(
    Boolean(initialError || initialMethod === "email")
  );
  const [isGateModalOpen, setIsGateModalOpen] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const [loginState, loginAction, isLoginPending] = useActionState(
    async (prev: ClientAuthActionState, formData: FormData) => {
      if (captchaToken) formData.set("captchaToken", captchaToken);
      const res = await signInWithPasswordAction(prev, formData);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      return res;
    },
    initialState
  );
  const [signupState, signupAction, isSignupPending] = useActionState(
    async (prev: ClientAuthActionState, formData: FormData) => {
      if (captchaToken) formData.set("captchaToken", captchaToken);
      const res = await signUpWithPasswordAction(prev, formData);
      setCaptchaToken("");
      setCaptchaResetKey((k) => k + 1);
      return res;
    },
    initialState
  );

  const activeState = mode === "login" ? loginState : signupState;
  const isPending = mode === "login" ? isLoginPending : isSignupPending;
  const redirectTarget = loginState.redirectTo || signupState.redirectTo;
  const isRedirecting = Boolean(redirectTarget);

  useEffect(() => {
    if (!redirectTarget) return;
    let cancelled = false;

    (async () => {
      await refresh();
      if (cancelled) return;
      router.replace(redirectTarget);
      router.refresh();
    })();

    return () => {
      cancelled = true;
    };
  }, [redirectTarget, refresh, router]);

  const hasActionFeedback = Boolean(
    loginState.error ||
      loginState.fieldErrors ||
      loginState.success ||
      loginState.needsEmailConfirmation ||
      signupState.error ||
      signupState.fieldErrors ||
      signupState.success ||
      signupState.needsEmailConfirmation ||
      googleError
  );

  useEffect(() => {
    if (hasActionFeedback) {
      setShowEmailForm(true);
    }
  }, [hasActionFeedback]);

  const urlErrorMessage =
    initialError && !hasActionFeedback && mode !== "signup"
      ? URL_ERROR_MAP[initialError]
      : undefined;
  const bannerError = activeState.error || googleError || urlErrorMessage;

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          {mode === "login" ? "تسجيل دخول العميل" : "إنشاء حساب عميل جديد"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          سجّل دخولك اختيارياً لإضافة تقييماتك للصنايعية ومتابعة حسابك بسهولة.
        </p>
      </div>

      {!showEmailForm ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <GoogleAuthButtonSection
              nextPath={nextPath}
              onErrorChange={setGoogleError}
            />
            <p className="text-center text-xs text-muted-foreground">
              دخول فوري بدون خطوة تأكيد البريد
            </p>
          </div>

          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-border" />
            <span className="bg-card px-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">
              أو
            </span>
            <span className="w-full border-t border-border" />
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsGateModalOpen(true)}
            icon={<Mail className="size-4" />}
            className="w-full"
          >
            المتابعة بالبريد الإلكتروني
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setShowEmailForm(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            <span>
              تغيير طريقة الدخول (استخدام <span dir="ltr">Google</span>)
            </span>
          </button>

          <EmailPasswordFormSection
            mode={mode}
            onModeChange={setMode}
            nextPath={nextPath}
            activeState={activeState}
            signupState={signupState}
            loginAction={loginAction}
            signupAction={signupAction}
            isPending={isPending}
            isRedirecting={isRedirecting}
            bannerError={bannerError}
            turnstileSiteKey={TURNSTILE_SITE_KEY}
            onCaptchaTokenChange={setCaptchaToken}
            captchaResetKey={captchaResetKey}
          />
        </div>
      )}

      <EmailAuthGateModal
        open={isGateModalOpen}
        onClose={() => setIsGateModalOpen(false)}
        isGoogleLoading={isModalGoogleLoading}
        onContinueWithGoogle={() => {
          setIsGateModalOpen(false);
          void signInWithGoogle();
        }}
        onContinueWithEmail={() => {
          setIsGateModalOpen(false);
          setShowEmailForm(true);
        }}
      />
    </div>
  );
}
