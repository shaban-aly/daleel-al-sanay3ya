"use client";

import { useState, useEffect, type ReactNode } from "react";
import { Bookmark, Trash2, RotateCcw } from "lucide-react";
import type { FavoritesHeaderProps } from "../types";

function formatTechnicianCount(count: number): ReactNode {
  if (count === 1) return "صنايعي واحد محفوظ";
  if (count === 2) return "صنايعيان محفوظان";
  if (count >= 3 && count <= 10) {
    return (
      <>
        <span dir="ltr" className="tabular-nums">
          {count}
        </span>{" "}
        صنايعية محفوظين
      </>
    );
  }
  return (
    <>
      <span dir="ltr" className="tabular-nums">
        {count}
      </span>{" "}
      صنايعي محفوظ
    </>
  );
}

export function FavoritesHeader({ count, onClear }: FavoritesHeaderProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  // إعادة ضبط حالة التأكيد تلقائياً بعد 4 ثوانٍ في حال لم يضغط المستخدم
  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => {
      setConfirmClear(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const handleClearClick = () => {
    if (confirmClear) {
      onClear();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
    }
  };

  const handleCancelConfirm = () => {
    setConfirmClear(false);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
      {/* عنوان الصفحة وعداد الفنيين */}
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-accent/10 text-accent border border-accent/20 shadow-2xs">
          <Bookmark className="size-5.5 fill-current" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-foreground">
            المفضلة
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            {formatTechnicianCount(count)} في قائمتك الخاصة
          </p>
        </div>
      </div>

      {/* زر مسح الكل مع تأكيد أمان تفاعلي */}
      {count > 0 && (
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {confirmClear && (
            <button
              type="button"
              onClick={handleCancelConfirm}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>تراجع</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClearClick}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all duration-150 active:scale-95 cursor-pointer select-none ${
              confirmClear
                ? "border-danger bg-danger text-on-danger shadow-xs"
                : "border-border bg-card text-muted-foreground hover:border-danger hover:text-danger hover:bg-elevated"
            }`}
            aria-label={confirmClear ? "تأكيد مسح كافة المفضلات" : "مسح كل المفضلات"}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>{confirmClear ? "تأكيد المسح؟" : "مسح الكل"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
