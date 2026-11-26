import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "action" | "secondary" | "danger";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent hover:opacity-90 active:scale-[0.99] motion-reduce:transform-none",
  action:
    "bg-action text-on-action hover:opacity-90 active:scale-[0.99] motion-reduce:transform-none",
  secondary:
    "bg-elevated text-foreground border border-border-strong hover:bg-popover active:scale-[0.99] motion-reduce:transform-none",
  danger:
    "bg-danger text-on-danger hover:opacity-90 active:scale-[0.99] motion-reduce:transform-none",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      isLoading = false,
      loadingText,
      icon,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading}
        className={cn(
          "inline-flex items-center justify-center gap-2",
          "min-h-12 px-5 py-2.5 rounded-xl",
          "font-semibold text-base leading-none",
          "transition-[background-color,border-color,color,opacity,transform] duration-150 motion-reduce:transform-none cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          variantStyles[variant],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2
              className="size-5 animate-spin motion-reduce:animate-none shrink-0"
              aria-hidden="true"
            />
            <span>{loadingText || "جاري التنفيذ…"}</span>
          </>
        ) : (
          <>
            {icon && (
              <span className="shrink-0" aria-hidden="true">
                {icon}
              </span>
            )}
            {children}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
