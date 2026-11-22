import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      helperText,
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

    const isTel = type === "tel";
    const isEmail = type === "email";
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

        <input
          ref={ref}
          id={inputId}
          type={type}
          dir={resolvedDir}
          inputMode={resolvedInputMode}
          spellCheck={resolvedSpellCheck}
          disabled={disabled}
          className={cn(
            "min-h-12 w-full rounded-xl bg-elevated border px-3.5 text-base text-foreground",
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
