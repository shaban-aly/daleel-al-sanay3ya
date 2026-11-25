"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  disablePasswordToggle?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      helperText,
      icon,
      disablePasswordToggle = false,
      id,
      dir,
      inputMode,
      disabled,
      spellCheck,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const [showPassword, setShowPassword] = React.useState(false);

    const isTel = type === "tel";
    const isEmail = type === "email";
    const isPassword = type === "password";
    const showToggle = isPassword && !disablePasswordToggle;
    const resolvedType = showToggle && showPassword ? "text" : type;
    const resolvedDir = dir || (isTel ? "ltr" : undefined);
    const resolvedInputMode = inputMode || (isTel ? "tel" : undefined);
    const resolvedSpellCheck =
      spellCheck ?? (isTel || isEmail ? false : undefined);

    return (
      <div className="w-full space-y-1.5 text-start">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-semibold text-foreground select-none"
          >
            {label}
          </label>
        )}

        <div className="relative w-full" dir={resolvedDir}>
          {icon && (
            <span
              className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none flex items-center justify-center size-4 shrink-0 z-10"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            dir={resolvedDir}
            inputMode={resolvedInputMode}
            spellCheck={resolvedSpellCheck}
            disabled={disabled}
            className={cn(
              "min-h-12 w-full rounded-xl bg-elevated border text-base text-foreground",
              icon ? "ps-10" : "ps-3.5",
              showToggle ? "pe-11" : "pe-3.5",
              "placeholder:text-muted-foreground transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed",
              error
                ? "border-danger focus-visible:ring-danger focus-visible:border-danger"
                : "border-border-strong focus-visible:ring-accent focus-visible:border-accent",
              className
            )}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? `${inputId}-error`
                : helperText
                ? `${inputId}-helper`
                : undefined
            }
            {...props}
          />

          {showToggle && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={disabled}
              aria-label={
                showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
              }
              aria-pressed={showPassword}
              className="absolute end-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {error && (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-xs font-semibold text-danger leading-relaxed"
          >
            {error}
          </p>
        )}

        {!error && helperText && (
          <p
            id={`${inputId}-helper`}
            className="text-xs text-muted-foreground leading-relaxed"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
