"use client";

import * as React from "react";
import { AlertCircle, Calendar, Eye, MessageSquareQuote, Phone } from "lucide-react";
import { cn, formatTelUrl } from "@/lib/utils";
import type { AdminClientUser } from "../types";
import {
  formatUserDate,
  getUserDerivedStatus,
  USER_STATUS_META,
} from "./user-config";

export interface UsersTableProps {
  users: AdminClientUser[];
  onViewUser: (user: AdminClientUser) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  users,
  onViewUser,
}) => {
  if (users.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا يوجد عملاء مطابقون
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على عملاء مطابقين للتبويب أو الفلتر أو البحث الحالي.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* جدول الديسكتوب */}
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">
                العميل
              </th>
              <th scope="col" className="py-3 px-4">
                الهاتف
              </th>
              <th scope="col" className="py-3 px-4">
                طريقة الدخول
              </th>
              <th scope="col" className="py-3 px-4">
                التقييمات
              </th>
              <th scope="col" className="py-3 px-4">
                الحالة
              </th>
              <th scope="col" className="py-3 px-4">
                تاريخ التسجيل
              </th>
              <th scope="col" className="py-3 px-4 text-end">
                الإجراء
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {users.map((user) => {
              const statusKey = getUserDerivedStatus(user);
              const statusMeta = USER_STATUS_META[statusKey];

              return (
                <tr
                  key={user.user_id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">
                      {user.full_name}
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs text-muted-foreground tabular-nums mt-0.5 text-end w-fit"
                    >
                      {user.email}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    {user.phone ? (
                      <span
                        dir="ltr"
                        className="text-xs font-mono tabular-nums text-foreground"
                      >
                        {user.phone}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        غير مسجل
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-elevated text-foreground border border-border-strong">
                      {user.auth_provider === "google" ? (
                        <span dir="ltr">Google</span>
                      ) : (
                        "البريد الإلكتروني"
                      )}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <MessageSquareQuote
                        className="size-3.5 text-accent shrink-0"
                        aria-hidden="true"
                      />
                      <span dir="ltr" className="tabular-nums">
                        {user.reviews_count}
                      </span>
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shrink-0",
                        statusMeta.badgeClass
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                    <span dir="ltr" className="tabular-nums font-mono">
                      {formatUserDate(user.created_at)}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => onViewUser(user)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>إدارة الحساب</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* كروت الموبايل */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {users.map((user) => {
          const statusKey = getUserDerivedStatus(user);
          const statusMeta = USER_STATUS_META[statusKey];

          return (
            <div
              key={user.user_id}
              className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground">
                    {user.full_name}
                  </div>
                  <div
                    dir="ltr"
                    className="text-xs text-muted-foreground tabular-nums mt-0.5 text-end w-fit"
                  >
                    {user.email}
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold shrink-0",
                    statusMeta.badgeClass
                  )}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-border gap-2">
                <span className="text-muted-foreground">الهاتف:</span>
                {user.phone ? (
                  <a
                    href={formatTelUrl(user.phone) || `tel:${user.phone}`}
                    dir="ltr"
                    className="min-h-11 px-2 -my-2 inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-foreground hover:text-accent rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
                    <span>{user.phone}</span>
                  </a>
                ) : (
                  <span className="text-muted-foreground">غير مسجل</span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border gap-2 flex-wrap">
                <span>
                  {user.auth_provider === "google" ? (
                    <span dir="ltr">Google</span>
                  ) : (
                    "البريد الإلكتروني"
                  )}{" "}
                  · التقييمات:{" "}
                  <span dir="ltr" className="font-bold text-foreground tabular-nums">
                    {user.reviews_count}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="size-3 shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums font-mono">
                    {formatUserDate(user.created_at)}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => onViewUser(user)}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Eye className="size-4 shrink-0" aria-hidden="true" />
                <span>إدارة الحساب</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
