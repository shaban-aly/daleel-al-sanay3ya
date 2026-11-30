import Link from "next/link";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { ClientSignOutButton } from "./ClientSignOutButton";

export interface AuthErrorCardProps {
  title: string;
  description: string;
  retryHref: string;
  signOutLabel?: string;
}

export function AuthErrorCard({
  title,
  description,
  retryHref,
  signOutLabel,
}: AuthErrorCardProps) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertCircle className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-foreground">{title}</h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
        <div className="flex flex-col gap-2.5">
          <Link
            href={retryHref}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90 transition-opacity"
          >
            إعادة المحاولة
          </Link>
          <ClientSignOutButton
            fullWidth
            label={signOutLabel}
            showIcon={false}
          />
        </div>
      </div>
    </div>
  );
}

export interface AuthRestrictedCardProps {
  title: string;
  description: string;
  signOutLabel?: string;
}

export function AuthRestrictedCard({
  title,
  description,
  signOutLabel,
}: AuthRestrictedCardProps) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12">
      <div className="rounded-[var(--radius-card)] border border-danger/30 bg-card p-6 shadow-[var(--card-shadow)] text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-foreground">{title}</h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
        <ClientSignOutButton
          fullWidth
          label={signOutLabel}
          showIcon={false}
        />
      </div>
    </div>
  );
}
