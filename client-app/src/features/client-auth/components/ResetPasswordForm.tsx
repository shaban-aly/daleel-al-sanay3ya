"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Lock, AlertCircle } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { updatePasswordAction } from "../recovery-actions";
import type { ClientAuthActionState } from "../types";

export interface ResetPasswordFormProps {
  hasSession: boolean;
}

const initialState: ClientAuthActionState = {};

export function ResetPasswordForm({ hasSession }: ResetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    initialState
  );

  if (!hasSession) {
    return (
      <div className="rounded-[var(--radius-card)] border border-border bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertCircle className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-foreground">
            انتهت صلاحية رابط الاستعادة
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            يرجى طلب رابط جديد لإعادة تعيين كلمة المرور لحسابك.
          </p>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
        >
          طلب رابط استعادة جديد
        </Link>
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
          isLoading={isPending}
          loadingText="جاري الحفظ..."
          className="w-full"
        >
          حفظ كلمة المرور الجديدة
        </Button>
      </form>
    </div>
  );
}
