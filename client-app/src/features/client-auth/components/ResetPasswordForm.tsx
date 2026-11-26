"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle, ShieldAlert } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { useClientSession } from "../hooks/useClientSession";
import { updatePasswordAction } from "../recovery-actions";
import { ClientSignOutButton } from "./ClientSignOutButton";
import type {
  ClientAuthActionState,
  ResetPasswordSessionStatus,
} from "../types";

export interface ResetPasswordFormProps {
  sessionStatus: ResetPasswordSessionStatus;
  blockedReason?: string | null;
}

const initialState: ClientAuthActionState = {};

export function ResetPasswordForm({
  sessionStatus,
  blockedReason,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const { refresh } = useClientSession();
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    initialState
  );
  const isRedirecting = Boolean(state.redirectTo);

  useEffect(() => {
    const target = state.redirectTo;
    if (!target) return;
    let cancelled = false;

    (async () => {
      await refresh();
      if (cancelled) return;
      router.replace(target);
      router.refresh();
    })();

    return () => {
      cancelled = true;
    };
  }, [state.redirectTo, refresh, router]);

  if (sessionStatus !== "valid") {
    const isRestricted =
      sessionStatus === "banned" ||
      sessionStatus === "deleted" ||
      sessionStatus === "wrong_role";

    let title = "انتهت صلاحية رابط الاستعادة";
    let description = "يرجى طلب رابط جديد لإعادة تعيين كلمة المرور لحسابك.";
    let ctaHref = "/forgot-password";
    let ctaLabel = "طلب رابط استعادة جديد";

    if (sessionStatus === "deleted") {
      title = "تم حذف هذا الحساب";
      description =
        blockedReason ||
        "تم حذف هذا الحساب من قِبل الإدارة ولا يمكن تعديل كلمة المرور أو استخدامه.";
    } else if (sessionStatus === "banned") {
      title = "الحساب مقيد من قِبل الإدارة";
      description =
        blockedReason ||
        "تم تقييد هذا الحساب من قِبل الإدارة ولا يمكن تغيير كلمة المرور.";
    } else if (sessionStatus === "wrong_role") {
      title = "هذا الحساب غير مخصص لبوابة العملاء";
      description =
        blockedReason ||
        "هذا البريد مسجل كحساب إدارة أو صنايعي، ولا يمكن تعديل كلمة مروره من بوابة العملاء.";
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
          isRestricted ? "border-danger/30" : "border-border"
        }`}
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          {isRestricted ? (
            <ShieldAlert className="size-6" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-6" aria-hidden="true" />
          )}
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-foreground">{title}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>
        {isRestricted ? (
          <ClientSignOutButton
            fullWidth
            label="تسجيل الخروج واستخدام حساب آخر"
            showIcon={false}
          />
        ) : (
          <Link
            href={ctaHref}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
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
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <Input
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
          loadingText="جاري الحفظ..."
          className="w-full"
        >
          حفظ كلمة المرور الجديدة
        </Button>
      </form>
    </div>
  );
}
