"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, User, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { useClientSession } from "../hooks/useClientSession";
import { completeClientProfileAction } from "../profile-actions";
import type { ClientAuthActionState } from "../types";

export interface CompleteProfileFormProps {
  initialName: string;
  initialPhone?: string | null;
  email: string;
  nextPath?: string;
}

const initialState: ClientAuthActionState = {};

export function CompleteProfileForm({
  initialName,
  initialPhone,
  email,
  nextPath = "/",
}: CompleteProfileFormProps) {
  const router = useRouter();
  const { refresh } = useClientSession();
  const [state, formAction, isPending] = useActionState(
    completeClientProfileAction,
    initialState
  );
  const isRedirecting = Boolean(state.redirectTo);
  const fullNameValue = state.fieldValues?.full_name ?? initialName;
  const phoneValue = state.fieldValues?.phone ?? (initialPhone || "");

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

  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5">
      <div className="text-center space-y-1.5">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          إكمال بيانات الحساب
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          راجع اسمك الذي سيظهر مع تقييماتك، ويمكنك إضافة رقم هاتفك اختيارياً.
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
        <input type="hidden" name="next" value={nextPath} />

        <div className="rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-muted-foreground flex items-center justify-between gap-2">
          <span>البريد الإلكتروني</span>
          <span dir="ltr" className="font-semibold text-foreground truncate">
            {email}
          </span>
        </div>

        <Input
          key={`full_name-${fullNameValue}`}
          name="full_name"
          type="text"
          label="الاسم الظاهر مع التقييمات"
          defaultValue={fullNameValue}
          placeholder="مثال: أحمد محمود"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          icon={<User className="size-4" />}
          error={state.fieldErrors?.full_name}
        />

        <Input
          key={`phone-${phoneValue}`}
          name="phone"
          type="tel"
          dir="ltr"
          label="رقم الموبايل (اختياري)"
          defaultValue={phoneValue}
          placeholder="01012345678"
          autoComplete="tel"
          helperText="لا يظهر رقم هاتفك للعامة في الدليل."
          icon={<Phone className="size-4" />}
          error={state.fieldErrors?.phone}
        />

        <div className="space-y-2.5 pt-1">
          <Button
            type="submit"
            variant="primary"
            isLoading={isPending || isRedirecting}
            loadingText="جاري الحفظ..."
            className="w-full"
          >
            حفظ البيانات والمتابعة
          </Button>

          <Link
            href={nextPath}
            className="inline-flex w-full items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded-xl font-semibold text-base leading-none bg-elevated text-foreground border border-border-strong hover:bg-popover transition-[background-color,border-color,color,box-shadow,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            تخطي الآن والمتابعة
          </Link>
        </div>
      </form>
    </div>
  );
}
