"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MailCheck,
} from "lucide-react";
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
import { PendingAuthMobileCards } from "./PendingAuthMobileCards";

export interface PendingAuthUsersTableProps {
  accounts: PendingAuthAccount[];
  confirmingId: string | null;
  copiedEmailId: string | null;
  copiedMessageId: string | null;
  onConfirmEmail: (account: PendingAuthAccount) => void;
  onCopyEmail: (account: PendingAuthAccount) => void;
  onCopyMessage: (account: PendingAuthAccount, message: string) => void;
}

export const PendingAuthUsersTable: React.FC<PendingAuthUsersTableProps> = ({
  accounts,
  confirmingId,
  copiedEmailId,
  copiedMessageId,
  onConfirmEmail,
  onCopyEmail,
  onCopyMessage,
}) => {
  if (accounts.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا توجد حسابات معلقة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لا توجد حسابات مطابقة للفلتر أو البحث الحالي في قائمة التسجيل غير المكتمل.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">
                المستخدم
              </th>
              <th scope="col" className="py-3 px-4">
                طريقة الدخول
              </th>
              <th scope="col" className="py-3 px-4">
                البوابة / النوع
              </th>
              <th scope="col" className="py-3 px-4">
                حالة التأكيد
              </th>
              <th scope="col" className="py-3 px-4">
                التواريخ
              </th>
              <th scope="col" className="py-3 px-4 text-end">
                الإجراءات
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {accounts.map((account) => {
              const intentMeta = PORTAL_INTENT_META[account.portal_intent];
              const isConfirming = confirmingId === account.user_id;
              const isEmailCopied = copiedEmailId === account.user_id;
              const isMessageCopied = copiedMessageId === account.user_id;
              const reminder = buildPendingAuthReminderContent(account);

              return (
                <tr
                  key={account.user_id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">
                      {account.full_name || "بدون اسم"}
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs text-muted-foreground tabular-nums mt-0.5 text-end w-fit"
                    >
                      {account.email}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-elevated text-foreground border border-border-strong">
                      {account.auth_provider === "google" ? (
                        <span dir="ltr">Google</span>
                      ) : (
                        "البريد الإلكتروني"
                      )}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold",
                        intentMeta.badgeClass
                      )}
                    >
                      {intentMeta.label}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    {account.email_confirmed ? (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold bg-accent/15 text-accent border border-accent/30">
                        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{getPendingAuthStatusLabel(account)}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold bg-warning text-on-warning">
                        <span>{getPendingAuthStatusLabel(account)}</span>
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-xs text-muted-foreground space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span>التسجيل:</span>
                      <span dir="ltr" className="tabular-nums text-foreground">
                        {formatUserDate(account.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>آخر دخول:</span>
                      <span dir="ltr" className="tabular-nums">
                        {account.last_sign_in_at
                          ? formatUserDate(account.last_sign_in_at)
                          : "لم يسجل بعد"}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                      {!account.email_confirmed && (
                        <Button
                          type="button"
                          variant="primary"
                          isLoading={isConfirming}
                          disabled={Boolean(confirmingId)}
                          onClick={() => onConfirmEmail(account)}
                          className="text-xs min-h-9 px-3 py-1.5 rounded-lg"
                        >
                          <MailCheck className="size-3.5" aria-hidden="true" />
                          <span>تأكيد البريد يدوياً</span>
                        </Button>
                      )}

                      <a
                        href={buildPendingAuthMailto(account)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-elevated px-2.5 min-h-9 text-xs font-semibold text-foreground hover:bg-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Mail className="size-3.5 text-accent" aria-hidden="true" />
                        <span>مراسلة</span>
                      </a>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => onCopyEmail(account)}
                        className="text-xs min-h-9 px-2.5 py-1.5 rounded-lg"
                      >
                        {isEmailCopied ? (
                          <Check className="size-3.5 text-action" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{isEmailCopied ? "تم النسخ" : "نسخ البريد"}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          onCopyMessage(account, `${reminder.subject}\n\n${reminder.body}`)
                        }
                        className="text-xs min-h-9 px-2.5 py-1.5 rounded-lg"
                      >
                        {isMessageCopied ? (
                          <Check className="size-3.5 text-action" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                        <span>{isMessageCopied ? "تم النسخ" : "نسخ الرسالة"}</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <PendingAuthMobileCards
        accounts={accounts}
        confirmingId={confirmingId}
        copiedEmailId={copiedEmailId}
        copiedMessageId={copiedMessageId}
        onConfirmEmail={onConfirmEmail}
        onCopyEmail={onCopyEmail}
        onCopyMessage={onCopyMessage}
      />
    </div>
  );
};
