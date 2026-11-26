import * as React from "react";
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "approved"
  | "verified"
  | "pending"
  | "rejected"
  | "expired";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant: BadgeVariant;
  showIcon?: boolean;
}

const variantStyles: Record<BadgeVariant, string> = {
  approved: "bg-action text-on-action",
  verified: "bg-accent text-on-accent",
  pending: "bg-warning text-on-warning",
  rejected: "bg-danger text-on-danger",
  expired: "bg-elevated text-muted-foreground border border-border-strong",
};

const defaultLabels: Record<BadgeVariant, string> = {
  approved: "حساب معتمد",
  verified: "موثق",
  pending: "قيد المراجعة",
  rejected: "مرفوض",
  expired: "منتهي الاشتراك",
};

const defaultIcons: Record<BadgeVariant, React.ReactNode> = {
  approved: <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />,
  verified: <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />,
  pending: <Clock className="size-3.5 shrink-0" aria-hidden="true" />,
  rejected: <XCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  expired: <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />,
};

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  showIcon = true,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shrink-0 select-none",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {showIcon && defaultIcons[variant]}
      <span>{children ?? defaultLabels[variant]}</span>
    </span>
  );
};
