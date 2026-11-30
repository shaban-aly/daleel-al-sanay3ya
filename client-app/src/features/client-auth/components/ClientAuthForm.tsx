"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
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
import { ResendConfirmationBox } from "./ResendConfirmationBox";
import { TurnstileWidget } from "./TurnstileWidget";

export interface ClientAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialMode?: "login" | "signup";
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
}: ClientAuthFormProps) {
  const router = useRouter();
  const { refresh } = useClientSession();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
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

  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    error: googleError,
  } = useGoogleSignIn(nextPath);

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

      {/* زر المتابعة بحساب Google */}
      <Button
        type="button"
        variant="secondary"
        onClick={signInWithGoogle}
        isLoading={isGoogleLoading}
        loadingText="جاري التحويل..."
        className="w-full"
      >
        <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
        <span>
          المتابعة بحساب <span dir="ltr">Google</span>
        </span>
      </Button>

      <div className="relative flex items-center justify-center">
        <span className="w-full border-t border-border" />
        <span className="bg-card px-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">
          أو بالبريد الإلكتروني
        </span>
        <span className="w-full border-t border-border" />
      </div>

      {/* تبويب التبديل بين الدخول والحساب الجديد */}
      <div
        role="tablist"
        aria-label="نوع العملية"
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-elevated p-1 border border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => setMode("login")}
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
          onClick={() => setMode("signup")}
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
          siteKey={TURNSTILE_SITE_KEY}
          onTokenChange={setCaptchaToken}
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
