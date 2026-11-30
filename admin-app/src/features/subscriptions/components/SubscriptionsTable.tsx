"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, AlertCircle } from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { formatAdminDate, formatEgyptianWhatsAppUrl } from "@/lib/utils";
import type { SubscriptionRequestItem } from "../types";
import { getSubscriptionPlanLabel } from "../utils";
import { SubscriptionMobileCard } from "./SubscriptionMobileCard";

export interface SubscriptionsTableProps {
  requests: SubscriptionRequestItem[];
  onViewReceipt: (request: SubscriptionRequestItem) => void;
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
                      <Avatar className="size-10 border border-border shrink-0">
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
                        <Link
                          href={`/technicians?modal=edit&id=${req.technician_id}`}
                          className="font-bold text-foreground hover:text-accent hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                        >
                          {req.technician_name}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span dir="ltr" className="tabular-nums font-mono">{req.technician_phone}</span>
                          {whatsappUrl && (
                            <>
                              <span>•</span>
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-action text-on-action px-2 py-0.5 rounded-md font-semibold hover:opacity-90 transition-opacity"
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
                          <span dir="ltr" className="tabular-nums font-mono font-bold text-foreground">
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
                    <span dir="ltr" className="tabular-nums font-mono">{formatAdminDate(req.created_at)}</span>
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
                      <div
                        className="bg-danger/10 border border-danger/30 rounded-lg px-2 py-1 text-foreground flex items-center gap-1 mt-1"
                        title={req.admin_note}
                      >
                        <AlertCircle className="size-3.5 text-danger shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          <span className="font-semibold">إدارة: </span>
                          {req.admin_note}
                        </span>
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
          <SubscriptionMobileCard
            key={req.id}
            request={req}
            formattedDate={formatAdminDate(req.created_at)}
            onViewReceipt={onViewReceipt}
          />
        ))}
      </div>
    </div>
  );
};
