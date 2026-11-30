"use client";

import * as React from "react";
import { AlertCircle, Calendar, Eye, MessageCircle, Phone } from "lucide-react";
import { cn, formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import type { ContactMessageItem } from "../types";
import { formatMessageDate, MESSAGE_STATUS_META } from "./message-config";

export interface MessagesTableProps {
  messages: ContactMessageItem[];
  onViewMessage: (message: ContactMessageItem) => void;
}

export const MessagesTable: React.FC<MessagesTableProps> = ({
  messages,
  onViewMessage,
}) => {
  if (messages.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا توجد رسائل في هذه القائمة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على رسائل مطابقة للتبويب أو كلمة البحث الحالية.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* جدول الديسكتوب والتابلت */}
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">
                المرسل
              </th>
              <th scope="col" className="py-3 px-4">
                الموضوع
              </th>
              <th scope="col" className="py-3 px-4">
                نص الرسالة
              </th>
              <th scope="col" className="py-3 px-4">
                الحالة
              </th>
              <th scope="col" className="py-3 px-4">
                التاريخ
              </th>
              <th scope="col" className="py-3 px-4 text-end">
                الإجراء
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {messages.map((msg) => {
              const statusMeta = MESSAGE_STATUS_META[msg.status];
              return (
                <tr
                  key={msg.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground">
                      {msg.sender_name}
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs text-muted-foreground tabular-nums font-mono mt-0.5 text-end w-fit"
                    >
                      {msg.phone}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-elevated text-foreground border border-border-strong">
                      {msg.subject}
                    </span>
                  </td>

                  <td className="py-3 px-4 max-w-xs">
                    <p
                      className="text-xs text-muted-foreground line-clamp-2 leading-relaxed"
                      title={msg.message}
                    >
                      {msg.message}
                    </p>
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
                      {formatMessageDate(msg.created_at)}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => onViewMessage(msg)}
                      aria-label={`معاينة والرد على رسالة ${msg.sender_name}`}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>معاينة والرد</span>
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
        {messages.map((msg) => {
          const statusMeta = MESSAGE_STATUS_META[msg.status];
          const telUrl = formatTelUrl(msg.phone);
          const replyPrompt = `مرحباً ${msg.sender_name}، بخصوص رسالتك في دليل الصنايعية (${msg.subject}): `;
          const whatsappUrl = formatEgyptianWhatsAppUrl(msg.phone, replyPrompt);

          return (
            <div
              key={msg.id}
              className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-foreground">
                    {msg.sender_name}
                  </div>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-elevated text-foreground border border-border-strong mt-1">
                    {msg.subject}
                  </span>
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

              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {msg.message}
              </p>

              <div className="text-xs text-muted-foreground flex items-center justify-between pt-2 border-t border-border gap-2 flex-wrap">
                <span dir="ltr" className="tabular-nums font-mono">
                  {msg.phone}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="size-3 shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums font-mono">
                    {formatMessageDate(msg.created_at)}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                {telUrl && (
                  <a
                    href={telUrl}
                    aria-label={`اتصال بـ ${msg.sender_name}`}
                    className="min-h-11 min-w-11 px-3 inline-flex items-center justify-center rounded-xl bg-elevated text-foreground border border-border-strong hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Phone className="size-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`واتساب ${msg.sender_name}`}
                    className="min-h-11 min-w-11 px-3 inline-flex items-center justify-center rounded-xl bg-action text-on-action hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onViewMessage(msg)}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-on-accent hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Eye className="size-4 shrink-0" aria-hidden="true" />
                  <span>معاينة والرد</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
