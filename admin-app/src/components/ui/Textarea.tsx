import * as React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Textarea — حقل نص متعدد الأسطر
 * نفس تصميم Input مع دعم resize والارتفاع الديناميكي.
 */

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  error?: string;
  helperText?: React.ReactNode;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const textareaId = id || generatedId;

    return (
      <div className="w-full min-w-0 space-y-1.5 text-start">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-semibold text-foreground select-none"
          >
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          className={cn(
            "min-h-24 w-full rounded-xl bg-elevated border px-3.5 py-3",
            "text-base text-foreground placeholder:text-muted-foreground",
            "transition-colors duration-150 resize-y",
            "focus-visible:outline-none focus-visible:ring-2",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            error
              ? "border-danger focus-visible:ring-danger focus-visible:border-danger"
              : "border-border-strong focus-visible:ring-accent focus-visible:border-accent",
            className
          )}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${textareaId}-error`
              : helperText
              ? `${textareaId}-helper`
              : undefined
          }
          {...props}
        />

        {error && (
          <p
            id={`${textareaId}-error`}
            role="alert"
            className="rounded-lg bg-danger/10 border border-danger/30 px-2.5 py-1.5 text-xs font-semibold text-foreground flex items-center gap-1.5 leading-relaxed"
          >
            <AlertCircle className="size-3.5 text-danger shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {!error && helperText && (
          <p
            id={`${textareaId}-helper`}
            className="text-xs text-muted-foreground leading-relaxed"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
