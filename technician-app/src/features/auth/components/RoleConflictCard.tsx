import { ShieldAlert, LogOut, ExternalLink } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { getClientAppUrl } from "@/lib/constants";
import type { BlockedAccountRole } from "../types";

export interface RoleConflictCardProps {
  blockedRole: BlockedAccountRole;
  email?: string | null;
}

export function RoleConflictCard({
  blockedRole,
  email,
}: RoleConflictCardProps) {
  const clientAppUrl = getClientAppUrl();
  const roleLabel =
    blockedRole === "admin" ? "حساب إدارة (أدمن)" : "حساب عميل في الدليل";

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-12 my-auto">
      <Card className="border-danger/30 p-6 sm:p-7 text-center space-y-5">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger/10 text-danger-text">
          <ShieldAlert className="size-7" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg sm:text-xl font-bold text-foreground">
            هذا الحساب غير مخصص لبوابة الصنايعية
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            أنت مسجل الدخول حالياً كـ{" "}
            <span className="font-bold text-foreground">{roleLabel}</span>.
            تطبق المنصة فصلاً صارماً للأدوار (حساب واحد لكل دور)، لذلك لا يمكن
            استخدام هذا الحساب للتسجيل أو الدخول كصنايعي.
          </p>
          {email && (
            <p className="text-xs text-muted-foreground pt-1">
              الحساب الحالي:{" "}
              <span dir="ltr" className="font-semibold text-foreground tabular-nums">
                {email}
              </span>
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-1">
          <form action="/auth/signout" method="post">
            <Button
              type="submit"
              variant="danger"
              icon={<LogOut className="size-4" />}
              className="w-full"
            >
              تسجيل الخروج واستخدام حساب آخر
            </Button>
          </form>

          {blockedRole === "client" && (
            <a
              href={clientAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-popover hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>الانتقال إلى الدليل العام للعملاء</span>
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}
