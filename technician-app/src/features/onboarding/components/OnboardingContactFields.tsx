"use client";

import type { RefObject } from "react";
import { Phone } from "lucide-react";
import { Input, WhatsAppIcon } from "@/components/ui";

export interface OnboardingContactFieldsProps {
  phone: string;
  whatsapp: string;
  sameAsPhone: boolean;
  phoneRef: RefObject<HTMLInputElement | null>;
  whatsappRef: RefObject<HTMLInputElement | null>;
  phoneError?: string;
  whatsappError?: string;
  onPhoneChange: (value: string) => void;
  onWhatsappChange: (value: string) => void;
  onSameAsPhoneChange: (checked: boolean) => void;
}

export function OnboardingContactFields({
  phone,
  whatsapp,
  sameAsPhone,
  phoneRef,
  whatsappRef,
  phoneError,
  whatsappError,
  onPhoneChange,
  onWhatsappChange,
  onSameAsPhoneChange,
}: OnboardingContactFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
      <Input
        ref={phoneRef}
        name="phone"
        type="tel"
        label="رقم الموبايل للاتصال"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder="01012345678…"
        required
        autoComplete="tel"
        className="text-end tabular-nums"
        icon={<Phone className="size-4" strokeWidth={2} />}
        error={phoneError}
      />

      <div className="space-y-3 rounded-xl border border-border bg-elevated p-3.5 sm:mt-[26px]">
        <label className="flex min-h-11 items-center justify-between gap-3 cursor-pointer select-none">
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <WhatsAppIcon className="size-4 text-action-text shrink-0" />
            <span>الواتساب نفس رقم الموبايل</span>
          </span>
          <input
            type="checkbox"
            checked={sameAsPhone}
            onChange={(e) => onSameAsPhoneChange(e.target.checked)}
            className="size-4 shrink-0 accent-accent cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          />
        </label>

        {!sameAsPhone && (
          <Input
            ref={whatsappRef}
            name="whatsapp"
            type="tel"
            label="رقم الواتساب"
            value={whatsapp}
            onChange={(e) => onWhatsappChange(e.target.value)}
            placeholder="01012345678…"
            required
            autoComplete="tel"
            className="text-end tabular-nums"
            icon={<WhatsAppIcon className="size-4 text-action-text" />}
            error={whatsappError}
          />
        )}
      </div>
    </div>
  );
}
