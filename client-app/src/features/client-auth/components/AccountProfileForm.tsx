"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  User,
  Mail,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { Button, Input } from "@/components/ui";
import { useClientSession } from "../hooks/useClientSession";
import { updateClientProfileAction } from "../profile-actions";
import type { ClientAuthActionState, ClientProfile } from "../types";

export interface AccountProfileFormProps {
  profile: ClientProfile;
}

const initialState: ClientAuthActionState = {};

export function AccountProfileForm({ profile }: AccountProfileFormProps) {
  const router = useRouter();
  const { refresh } = useClientSession();
  const [state, formAction, isPending] = useActionState(
    updateClientProfileAction,
    initialState
  );
  const fullNameValue = state.fieldValues?.full_name ?? profile.full_name;
  const phoneValue = state.fieldValues?.phone ?? (profile.phone || "");

  useEffect(() => {
    if (!state.success) return;
    let cancelled = false;

    (async () => {
      await refresh();
      if (cancelled) return;
      router.refresh();
    })();

    return () => {
      cancelled = true;
    };
  }, [state, refresh, router]);

  return (
    <section
      aria-labelledby="account-profile-heading"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-[var(--card-shadow)] space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div>
          <h2
            id="account-profile-heading"
            className="text-base sm:text-lg font-bold text-foreground"
          >
            بياناتي الشخصية
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            تحديث اسمك الظاهر في التقييمات ورقم الهاتف الاختياري
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1 text-xs font-semibold text-muted-foreground">
          {profile.auth_provider === "google" ? (
            <>
              <span>حساب</span>
              <span dir="ltr">Google</span>
            </>
          ) : (
            <span>البريد الإلكتروني</span>
          )}
        </span>
      </div>

      {profile.is_banned && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-4 text-xs sm:text-sm font-semibold text-danger"
        >
          <ShieldAlert className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p>تم تقييد هذا الحساب من قِبل الإدارة ولا يمكنه تعديل البيانات أو إضافة تقييمات.</p>
            {profile.banned_reason && (
              <p className="text-xs font-normal">
                السبب: {profile.banned_reason}
              </p>
            )}
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-action/40 bg-action/15 p-3.5 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5 text-action"
            aria-hidden="true"
          />
          <span>{state.success}</span>
        </div>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <div className="rounded-xl border border-border bg-elevated px-3.5 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground font-semibold">
            <Mail className="size-4" aria-hidden="true" />
            <span>البريد الإلكتروني</span>
          </span>
          <span dir="ltr" className="font-semibold text-foreground truncate">
            {profile.email}
          </span>
        </div>

        <Input
          key={`full_name-${fullNameValue}`}
          name="full_name"
          type="text"
          label="الاسم الكامل"
          defaultValue={fullNameValue}
          required
          minLength={2}
          maxLength={80}
          disabled={profile.is_banned}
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
          disabled={profile.is_banned}
          helperText="يظل رقم هاتفك خاصاً بك ولا يُعرض للجمهور."
          icon={<Phone className="size-4" />}
          error={state.fieldErrors?.phone}
        />

        <Button
          type="submit"
          variant="primary"
          disabled={profile.is_banned}
          isLoading={isPending}
          loadingText="جاري الحفظ..."
          className="w-full sm:w-auto"
        >
          حفظ التعديلات
        </Button>
      </form>
    </section>
  );
}
