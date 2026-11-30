"use client";

import * as React from "react";
import { Edit2, Calendar, Banknote } from "lucide-react";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import type { PlanCode, SubscriptionPlanRow } from "../types";

export interface SubscriptionPlansListProps {
  plans: SubscriptionPlanRow[];
  onEditPlan: (code: PlanCode) => void;
}

export const SubscriptionPlansList: React.FC<SubscriptionPlansListProps> = ({
  plans,
  onEditPlan,
}) => {
  if (plans.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          لا توجد باقات اشتراك مسجلة حالياً.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {plans.map((plan) => (
        <Card
          key={plan.code}
          className="transition-colors hover:border-border-strong"
        >
          <CardContent className="p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-foreground">
                    {plan.name_ar}
                  </h3>
                  <span
                    dir="ltr"
                    className="inline-flex items-center rounded-md bg-elevated border border-border px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums"
                  >
                    {plan.code}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  ترتيب العرض:{" "}
                  <span dir="ltr" className="tabular-nums font-semibold">
                    {plan.sort_order}
                  </span>
                </p>
              </div>

              <Badge variant={plan.is_active ? "approved" : "expired"}>
                {plan.is_active ? "مفعّلة" : "معطّلة"}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-elevated border border-border p-3">
              <div className="flex items-center gap-2">
                <Calendar
                  className="size-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">المدة</p>
                  <p className="text-sm font-bold text-foreground">
                    <span dir="ltr" className="tabular-nums">
                      {plan.duration_days}
                    </span>{" "}
                    يوم
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Banknote
                  className="size-4 text-action shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">السعر</p>
                  <p className="text-sm font-bold text-foreground">
                    <span dir="ltr" className="tabular-nums">
                      {plan.price_egp}
                    </span>{" "}
                    ج.م
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                variant="secondary"
                icon={<Edit2 className="size-4" aria-hidden="true" />}
                onClick={() => onEditPlan(plan.code)}
                className="min-h-10 px-4 text-sm"
              >
                تعديل
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
