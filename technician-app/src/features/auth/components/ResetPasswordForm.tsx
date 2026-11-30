"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle, LogOut } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { updatePasswordAction } from "../recovery-actions";
import type {
  ResetPasswordSessionStatus,
  TechAuthActionState,
} from "../types";

export interface ResetPasswordFormProps {
  sessionStatus: ResetPasswordSessionStatus;
  blockedReason?: string | null;
}

const initialState: TechAuthActionState = {};

export function ResetPasswordForm({
  sessionStatus,
  blockedReason,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    initialState
  );
  const isRedirecting = Boolean(state.redirectTo);

  useEffect(() => {
    const target = state.redirectTo;
    if (!target) return;
    router.replace(target);
    router.refresh();
  }, [state.redirectTo, router]);

  useEffect(() => {
    if (state.fieldErrors?.password) {
      passwordRef.current?.focus();
    } else if (state.fieldErrors?.confirmPassword) {
      confirmPasswordRef.current?.focus();
    }
  }, [state.fieldErrors]);

  if (sessionStatus !== "valid") {
    const isWrongRole = sessionStatus === "wrong_role";
    let title = "انتهت صلاحية رابط الاستعادة";
    let description = "يرجى طلب رابط جديد لإعادة تعيين كلمة المرور لحسابك.";
    let ctaHref = "/forgot-password";
    let ctaLabel = "طلب رابط استعادة جديد";

    if (isWrongRole) {
      title = "هذا الحساب غير مخصص لبوابة الصنايعية";
      description =
        blockedReason ||
        "هذا البريد مسجل كحساب إدارة أو عميل، ولا يمكن تعديل كلمة مروره من بوابة الصنايعية.";
    } else if (sessionStatus === "unconfirmed") {
      title = "يرجى تأكيد البريد الإلكتروني أولاً";
      description =
        "يجب تأكيد بريدك الإلكتروني أولاً قبل تعيين كلمة مرور جديدة.";
      ctaHref = "/login";
      ctaLabel = "العودة لتسجيل الدخول";
    } else if (sessionStatus === "verification_failed") {
      title = "تعذر التحقق من صلاحية الحساب";
      description =
        "حدث خطأ مؤقت أثناء التحقق من الحساب. يرجى المحاولة مرة أخرى لاحقاً.";
    }

    return (
      <div
        className={`rounded-[var(--radius-card)] border bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4 ${
          isWrongRole ? "border-danger/30" : "border-border"
        }`}
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger-text">
          <AlertCircle className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-foreground">{title}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        {isWrongRole ? (
          <form action="/auth/signout" method="post">
            <Button
              type="submit"
              variant="danger"
              icon={<LogOut className="size-4" />}
              className="w-full"
            >
              تسجيل الخروج واستخدام حساب آخر
            </Button>
          </form>
        ) : (
          <Link
            href={ctaHref}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {ctaLabel}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          تعيين كلمة مرور جديدة
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          اختر كلمة مرور جديدة قوية لحسابك (6 أحرف على الأقل).
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger-text"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <Input
          ref={passwordRef}
          name="password"
          type="password"
          dir="ltr"
          label="كلمة المرور الجديدة"
          placeholder="••••••••"
          required
          minLength={6}
          autoComplete="new-password"
          icon={<Lock className="size-4" />}
          error={state.fieldErrors?.password}
        />

        <Input
          ref={confirmPasswordRef}
          name="confirmPassword"
          type="password"
          dir="ltr"
          label="تأكيد كلمة المرور"
          placeholder="••••••••"
          required
          minLength={6}
          autoComplete="new-password"
          icon={<Lock className="size-4" />}
          error={state.fieldErrors?.confirmPassword}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending || isRedirecting}
          loadingText="جاري الحفظ…"
          className="w-full"
        >
          حفظ كلمة المرور الجديدة
        </Button>
      </form>
    </div>
  );
}
