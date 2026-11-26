"use client";

import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui";
import { formatArabicFullDate } from "@/lib/utils";

export interface CalendarReminderButtonProps {
  subscriptionEndsAt: string | null;
  technicianName: string;
  isSubscriptionFuture: boolean;
}

function toIcsUtcDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function CalendarReminderButton({
  subscriptionEndsAt,
  technicianName,
  isSubscriptionFuture,
}: CalendarReminderButtonProps) {
  if (!subscriptionEndsAt || !isSubscriptionFuture) return null;

  const endMs = new Date(subscriptionEndsAt).getTime();
  if (!Number.isFinite(endMs)) {
    return null;
  }

  const endDateText = formatArabicFullDate(subscriptionEndsAt);

  function handleDownloadIcs() {
    const fiveDaysMs = 5 * 86_400_000;
    const minFutureMs = Date.now() + 60 * 60 * 1000;
    const reminderStart = new Date(Math.max(minFutureMs, endMs - fiveDaysMs));
    const reminderEnd = new Date(reminderStart.getTime() + 30 * 60 * 1000);
    const nowStamp = toIcsUtcDate(new Date());

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Daleel Al-Sanay3ya//Technician Portal//AR",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:sub-reminder-${endMs}@daleel-al-sanay3ya`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsUtcDate(reminderStart)}`,
      `DTEND:${toIcsUtcDate(reminderEnd)}`,
      `SUMMARY:${escapeIcsText(`تذكير تجديد اشتراك دليل الصنايعية — ${technicianName}`)}`,
      `DESCRIPTION:${escapeIcsText(`ينتهي اشتراكك في دليل الصنايعية يوم ${endDateText}. جدّد مبكراً للحفاظ على ظهورك في الدليل.`)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText("موعد تجديد اشتراك دليل الصنايعية")}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "subscription-renewal-reminder.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={handleDownloadIcs}
      icon={<CalendarPlus className="size-4" strokeWidth={2} />}
      className="w-full sm:w-auto text-sm min-h-11 px-4"
    >
      تنزيل تذكير تقويم قبل الانتهاء بـ 5 أيام
    </Button>
  );
}
