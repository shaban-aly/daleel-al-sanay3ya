"use client";

import * as React from "react";
import { Calendar, Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { PendingAuthAccount } from "../types";
import { formatUserDate } from "./user-config";
import {
  PORTAL_INTENT_META,
  buildPendingAuthMailto,
  buildPendingAuthReminderContent,
  getPendingAuthStatusLabel,
} from "./pending-auth-utils";

export interface PendingAuthMobileCardsProps {
  accounts: PendingAuthAccount[];
  confirmingId: string | null;
  copiedEmailId: string | null;
  copiedMessageId: string | null;
  onConfirmEmail: (account: PendingAuthAccount) => void;
  onCopyEmail: (account: PendingAuthAccount) => void;
  onCopyMessage: (account: PendingAuthAccount, message: string) => void;
}

export const PendingAuthMobileCards: React.FC<PendingAuthMobileCardsProps> = ({
  accounts,
  confirmingId,
  copiedEmailId,
  copiedMessageId,
  onConfirmEmail,
  onCopyEmail,
  onCopyMessage,
}) => {
  return (
    <div className="md:hidden space-y-3">
      {accounts.map((account) => {
        const intentMeta = PORTAL_INTENT_META[account.portal_intent];
        const isConfirming = confirmingId === account.user_id;
        const isEmailCopied = copiedEmailId === account.user_id;
        const isMessageCopied = copiedMessageId === account.user_id;
        const reminder = buildPendingAuthReminderContent(account);

        return (
          <div
            key={account.user_id}
            className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-sm text-foreground truncate">
                  {account.full_name || "بدون اسم"}
                </div>
                <div
                  dir="ltr"
                  className="text-xs text-muted-foreground tabular-nums truncate text-end w-fit mt-0.5"
                >
                  {account.email}
                </div>
              </div>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold shrink-0",
                  intentMeta.badgeClass
                )}
              >
                {intentMeta.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold bg-elevated text-foreground border border-border-strong">
                {account.auth_provider === "google" ? (
                  <span dir="ltr">Google</span>
                ) : (
                  "البريد الإلكتروني"
                )}
              </span>
              {account.email_confirmed ? (
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold bg-accent/15 text-accent border border-accent/30">
                  {getPendingAuthStatusLabel(account)}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 font-bold bg-warning text-on-warning">
                  {getPendingAuthStatusLabel(account)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-1 border-t border-border">
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3.5" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums">
                  {formatUserDate(account.created_at)}
                </span>
              </span>
              <span>
                آخر دخول:{" "}
                <span dir="ltr" className="tabular-nums">
                  {account.last_sign_in_at
                    ? formatUserDate(account.last_sign_in_at)
                    : "لم يسجل بعد"}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!account.email_confirmed && (
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isConfirming}
                  disabled={Boolean(confirmingId)}
                  onClick={() => onConfirmEmail(account)}
                  className="flex-1 min-h-10 px-3 py-1.5 rounded-lg text-xs"
                >
                  <MailCheck className="size-3.5" aria-hidden="true" />
                  <span>تأكيد البريد يدوياً</span>
                </Button>
              )}

              <a
                href={buildPendingAuthMailto(account)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-elevated px-3 min-h-10 text-xs font-semibold text-foreground hover:bg-card transition-colors"
              >
                <Mail className="size-3.5 text-accent" aria-hidden="true" />
                <span>مراسلة</span>
              </a>

              <Button
                type="button"
                variant="secondary"
                onClick={() => onCopyEmail(account)}
                className="min-h-10 px-3 py-1.5 rounded-lg text-xs"
              >
                {isEmailCopied ? "تم نسخ البريد" : "نسخ البريد"}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  onCopyMessage(account, `${reminder.subject}\n\n${reminder.body}`)
                }
                className="min-h-10 px-3 py-1.5 rounded-lg text-xs"
              >
                {isMessageCopied ? "تم نسخ الرسالة" : "نسخ الرسالة"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
