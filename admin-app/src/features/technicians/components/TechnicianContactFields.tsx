"use client";

import * as React from "react";
import { Input } from "@/components/ui";

export interface TechnicianContactFieldsProps {
  phone: string;
  whatsapp: string;
  isSameAsPhone: boolean;
  onPhoneChange: (val: string) => void;
  onWhatsappChange: (val: string) => void;
  onToggleSameAsPhone: (checked: boolean) => void;
  disabled?: boolean;
}

export const TechnicianContactFields: React.FC<TechnicianContactFieldsProps> = ({
  phone,
  whatsapp,
  isSameAsPhone,
  onPhoneChange,
  onWhatsappChange,
  onToggleSameAsPhone,
  disabled = false,
}) => {
  const whatsappId = React.useId();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Input
        label="رقم الهاتف المحمول *"
        type="tel"
        dir="ltr"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder="01xxxxxxxxx"
        disabled={disabled}
        required
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor={whatsappId}
            className="block text-sm font-semibold text-foreground select-none"
          >
            رقم الواتساب *
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isSameAsPhone}
              onChange={(e) => onToggleSameAsPhone(e.target.checked)}
              className="rounded text-accent focus:ring-accent accent-accent size-3.5"
            />
            <span>نفس الهاتف</span>
          </label>
        </div>
        <Input
          id={whatsappId}
          type="tel"
          dir="ltr"
          value={whatsapp}
          onChange={(e) => onWhatsappChange(e.target.value)}
          placeholder="01xxxxxxxxx أو 201xxxxxxxxx"
          disabled={disabled}
          required
        />
      </div>
    </div>
  );
};
