import Link from "next/link";
import { AlertCircle, LogIn, RefreshCw, ShieldAlert, UserCheck } from "lucide-react";
import type { OwnReview } from "../types";

export interface ReviewStatusGateProps {
  technicianId: string;
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  isAuthenticated: boolean;
  profileCompleted: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isSelfTechnician: boolean;
  ownReview: OwnReview | null;
}

/**
 * يعرض حالة الأهلية للتقييم (زائر، غير مكتمل البيانات، مقيد، تقييم ذاتي، أو تقييم مخفي)
 * ويعيد null عندما يكون العميل مؤهلاً لإضافة أو تعديل التقييم.
 */
export function ReviewStatusGate({
  technicianId,
  isLoading,
  error,
  onRetry,
  isAuthenticated,
  profileCompleted,
  isBanned,
  isDeleted,
  isSelfTechnician,
  ownReview,
}: ReviewStatusGateProps) {
  const currentPath = `/technicians/${technicianId}`;

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="h-28 rounded-2xl border border-border bg-elevated animate-pulse"
      />
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-danger/30 bg-danger/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="flex items-start gap-2.5 text-start">
          <AlertCircle className="size-5 shrink-0 mt-0.5 text-danger" aria-hidden="true" />
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-danger">
              تعذر التحقق من حالة التقييم
            </h3>
            <p className="text-xs text-foreground/80">{error}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-elevated px-4 py-2 text-xs sm:text-sm font-bold text-foreground hover:bg-popover transition-colors cursor-pointer"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        )}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-border bg-elevated p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 text-start">
          <h3 className="text-sm font-bold text-foreground">
            هل تعاملت مع هذا الصنايعي؟
          </h3>
          <p className="text-xs text-muted-foreground">
            سجّل دخولك الآن لتتمكن من إضافة تقييمك ومساعدة أهالي السويس.
          </p>
        </div>
        <Link
          href={`/login?next=${encodeURIComponent(currentPath)}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-bold text-on-accent hover:opacity-90 transition-opacity"
        >
          <LogIn className="size-4" aria-hidden="true" />
          <span>سجل دخولك لإضافة تقييم</span>
        </Link>
      </div>
    );
  }

  if (isBanned || isDeleted) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-xs sm:text-sm font-semibold text-danger"
      >
        <ShieldAlert className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
        <span>حسابك مقيد حالياً ولا يمكنه إضافة أو تعديل التقييمات.</span>
      </div>
    );
  }

  if (isSelfTechnician) {
    return (
      <div className="rounded-2xl border border-border bg-elevated p-4 text-xs sm:text-sm font-semibold text-muted-foreground">
        لا يمكنك إضافة تقييم لملفك الشخصي كصنايعي.
      </div>
    );
  }

  if (!profileCompleted) {
    return (
      <div className="rounded-2xl border border-warning/40 bg-warning/15 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 text-start">
          <h3 className="text-sm font-bold text-foreground">
            أكمل بيانات حسابك لإضافة تقييم
          </h3>
          <p className="text-xs text-muted-foreground">
            خطوة سريعة لتأكيد اسمك الظاهر في التقييمات قبل النشر.
          </p>
        </div>
        <Link
          href={`/complete-profile?next=${encodeURIComponent(currentPath)}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-warning px-4 py-2 text-xs sm:text-sm font-bold text-on-warning hover:opacity-90 transition-opacity"
        >
          <UserCheck className="size-4" aria-hidden="true" />
          <span>إكمال البيانات الآن</span>
        </Link>
      </div>
    );
  }

  if (ownReview?.status === "hidden") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-xs sm:text-sm font-semibold text-danger space-y-1"
      >
        <p>تم إخفاء تقييمك السابق لهذا الصنايعي من قِبل الإدارة ولا يمكن تعديله.</p>
        {ownReview.hidden_reason && (
          <p className="text-xs font-normal">السبب: {ownReview.hidden_reason}</p>
        )}
      </div>
    );
  }

  return null;
}
