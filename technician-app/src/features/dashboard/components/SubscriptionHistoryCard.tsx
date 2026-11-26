import { History } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { formatArabicFullDate } from "@/lib/utils";
import { formatMetricNumber } from "../analytics";
import type { SubscriptionRequestItem } from "../types";

export interface SubscriptionHistoryCardProps {
  requests: SubscriptionRequestItem[];
}

const REQUEST_STATUS_LABEL: Record<SubscriptionRequestItem["status"], string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export function SubscriptionHistoryCard({
  requests,
}: SubscriptionHistoryCardProps) {
  return (
    <Card className="p-4 md:p-5 space-y-4">
      <div className="flex items-center gap-2 text-start">
        <History
          className="size-4 text-accent-text shrink-0"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h2 className="text-base font-bold text-foreground">
          سجل طلبات التجديد الأخيرة
        </h2>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-xl border border-border bg-elevated p-6 text-center space-y-2">
          <History
            className="mx-auto size-7 text-muted-foreground"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="text-sm font-bold text-foreground">
            لا توجد طلبات تجديد مرسلة حتى الآن
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            عند إرسال أول إيصال تحويل، ستظهر حالة الطلب وملاحظات الإدارة هنا.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {requests.map((req) => (
            <li
              key={req.id}
              className="rounded-xl border border-border bg-elevated p-3 space-y-1.5 text-start"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <span>
                    {req.requested_days ? (
                      <>
                        باقة{" "}
                        <span dir="ltr" className="tabular-nums">
                          {req.requested_days}
                        </span>{" "}
                        يوم
                      </>
                    ) : (
                      "طلب تجديد"
                    )}
                  </span>
                  {req.expected_amount_egp !== null && (
                    <span className="text-muted-foreground font-semibold">
                      (
                      <span dir="ltr" className="tabular-nums">
                        {formatMetricNumber(req.expected_amount_egp)}
                      </span>{" "}
                      ج.م)
                    </span>
                  )}
                </div>
                <Badge variant={req.status}>
                  {REQUEST_STATUS_LABEL[req.status]}
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground">
                تاريخ الإرسال:{" "}
                <span dir="ltr" className="tabular-nums">
                  {formatArabicFullDate(req.created_at)}
                </span>
              </p>

              {req.admin_note && (
                <p className="text-xs text-foreground rounded-lg bg-card px-2.5 py-1.5 border border-border leading-relaxed">
                  ملاحظة الإدارة: {req.admin_note}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
