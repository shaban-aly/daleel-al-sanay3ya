"use client";

import * as React from "react";
import {
  Eye,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { SubscriptionRequestItem } from "../types";
import { getSubscriptionPlanLabel } from "../utils";

export interface SubscriptionsTableProps {
  requests: SubscriptionRequestItem[];
  onViewReceipt: (request: SubscriptionRequestItem) => void;
}

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return dateStr;
  }
}

export const SubscriptionsTable: React.FC<SubscriptionsTableProps> = ({
  requests,
  onViewReceipt,
}) => {
  if (requests.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle className="size-10 text-muted-foreground mx-auto" aria-hidden="true" />
        <h3 className="text-base font-bold text-foreground">
          لا توجد طلبات إيصالات في هذه القائمة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على أي نتائج مطابقة للفلترة أو البحث المختار.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1) جدول الديسكتوب والتابلت */}
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">الصنايعي</th>
              <th scope="col" className="py-3 px-4">المهنة والمنطقة</th>
              <th scope="col" className="py-3 px-4">الباقة المطلوبة</th>
              <th scope="col" className="py-3 px-4">تاريخ الرفع</th>
              <th scope="col" className="py-3 px-4">الحالة</th>
              <th scope="col" className="py-3 px-4">ملاحظات</th>
              <th scope="col" className="py-3 px-4 text-end">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {requests.map((req) => {
              const whatsappUrl = formatEgyptianWhatsAppUrl(
                req.technician_whatsapp ?? ""
              );

              return (
                <tr
                  key={req.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  {/* بيانات الصنايعي */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-accent/15 text-accent font-bold flex items-center justify-center shrink-0 text-sm overflow-hidden border border-border">
                        {req.full_avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={req.full_avatar_url}
                            alt={req.technician_name}
                            className="size-full object-cover"
                          />
                        ) : (
                          req.technician_name.slice(0, 1)
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-foreground">
                          {req.technician_name}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span dir="ltr" className="tabular-nums font-mono">{req.technician_phone}</span>
                          {whatsappUrl && (
                            <>
                              <span>•</span>
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-action hover:underline font-semibold"
                              >
                                واتساب
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* المهنة والمنطقة */}
                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground">
                      {req.category_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {req.area_name}
                    </div>
                  </td>

                  {/* الباقة المطلوبة */}
                  <td className="py-3 px-4 text-xs">
                    <div className="font-semibold text-foreground">
                      {getSubscriptionPlanLabel(req.plan_code, req.requested_days)}
                    </div>
                    <div className="text-muted-foreground mt-0.5">
                      {req.expected_amount_egp !== null ? (
                        <>
                          <span dir="ltr" className="tabular-nums font-mono font-bold text-action">
                            {req.expected_amount_egp.toLocaleString("en-US")}
                          </span>{" "}
                          ج.م
                        </>
                      ) : (
                        <span>
                          <span dir="ltr" className="tabular-nums font-mono">
                            {req.requested_days ?? 30}
                          </span>{" "}
                          يوم
                        </span>
                      )}
                    </div>
                  </td>

                  {/* تاريخ الرفع */}
                  <td className="py-3 px-4 text-xs text-muted-foreground">
                    <span dir="ltr" className="tabular-nums font-mono">{formatDate(req.created_at)}</span>
                  </td>

                  {/* الحالة */}
                  <td className="py-3 px-4">
                    {req.status === "pending" && (
                      <Badge variant="pending">قيد المراجعة</Badge>
                    )}
                    {req.status === "approved" && (
                      <Badge variant="approved">تم القبول</Badge>
                    )}
                    {req.status === "rejected" && (
                      <Badge variant="rejected">مرفوض</Badge>
                    )}
                  </td>

                  {/* ملاحظات */}
                  <td className="py-3 px-4 max-w-xs text-xs">
                    {req.note && (
                      <div className="text-foreground truncate" title={req.note}>
                        <span className="font-semibold text-muted-foreground">صنايعي: </span>
                        {req.note}
                      </div>
                    )}
                    {req.admin_note && (
                      <div className="text-danger truncate mt-0.5" title={req.admin_note}>
                        <span className="font-semibold">إدارة: </span>
                        {req.admin_note}
                      </div>
                    )}
                    {!req.note && !req.admin_note && (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* زر المعاينة */}
                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(req)}
                      aria-label={`معاينة إيصال سداد الصنايعي ${req.technician_name}`}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>معاينة الإيصال</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 2) كروت الموبايل */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {requests.map((req) => (
          <div
            key={req.id}
            className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <Avatar className="size-10 border border-border">
                  {req.full_avatar_url && (
                    <AvatarImage
                      src={req.full_avatar_url}
                      alt={req.technician_name}
                    />
                  )}
                  <AvatarFallback className="bg-accent/15 text-accent">
                    {req.technician_name.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-bold text-foreground">
                    {req.technician_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {req.category_name} — {req.area_name}
                  </div>
                </div>
              </div>
              {req.status === "pending" && (
                <Badge variant="pending">قيد المراجعة</Badge>
              )}
              {req.status === "approved" && (
                <Badge variant="approved">تم القبول</Badge>
              )}
              {req.status === "rejected" && (
                <Badge variant="rejected">مرفوض</Badge>
              )}
            </div>

            <div className="text-xs text-muted-foreground flex items-center justify-between pt-1 border-t border-border">
              <span dir="ltr" className="tabular-nums font-mono">{req.technician_phone}</span>
              <span className="flex items-center gap-1">
                <Calendar className="size-3" aria-hidden="true" />
                <span dir="ltr" className="tabular-nums font-mono">{formatDate(req.created_at)}</span>
              </span>
            </div>

            <div className="text-xs flex items-center justify-between bg-elevated px-2.5 py-1.5 rounded-lg border border-border">
              <span className="font-semibold text-foreground">
                {getSubscriptionPlanLabel(req.plan_code, req.requested_days)}
              </span>
              {req.expected_amount_egp !== null && (
                <span className="font-bold text-action">
                  <span dir="ltr" className="tabular-nums font-mono">
                    {req.expected_amount_egp.toLocaleString("en-US")}
                  </span>{" "}
                  ج.م
                </span>
              )}
            </div>

            {req.note && (
              <div className="text-xs bg-elevated p-2 rounded-lg text-foreground border border-border-strong">
                <span className="font-semibold text-muted-foreground">ملاحظة الصنايعي: </span>
                {req.note}
              </div>
            )}

            {req.admin_note && (
              <div className="text-xs bg-elevated p-2 rounded-lg text-danger border border-danger/30">
                <span className="font-semibold">ملاحظة الإدارة: </span>
                {req.admin_note}
              </div>
            )}

            <button
              type="button"
              onClick={() => onViewReceipt(req)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Eye className="size-4" aria-hidden="true" />
              <span>معاينة الإيصال واتخاذ القرار</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
