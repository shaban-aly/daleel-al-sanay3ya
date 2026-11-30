"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getAdminContact } from "@/lib/constants";

interface FloatingWhatsAppButtonProps {
  whatsappLink?: string;
}

export function FloatingWhatsAppButton({
  whatsappLink,
}: FloatingWhatsAppButtonProps) {
  const pathname = usePathname();
  const resolvedWhatsappLink = whatsappLink || getAdminContact().whatsappLink;

  // إخفاء زر واتساب الإدارة في صفحة بروفايل الفني وصفحة طلب فني لمنع التشتيت
  if (
    pathname.startsWith("/technicians/") ||
    pathname.startsWith("/request-technician")
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-20 lg:bottom-6 end-4 sm:end-6 z-40">
      <a
        href={resolvedWhatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل مع إدارة دليل الصنايعية عبر واتساب"
        className="group relative flex size-12 sm:size-14 items-center justify-center rounded-full bg-action text-on-action shadow-[var(--card-shadow)] hover:opacity-95 active:scale-95 transition-all select-none"
      >
        <WhatsAppIcon
          className="relative size-6 sm:size-7 shrink-0 transition-transform group-hover:scale-110"
          aria-hidden="true"
        />
      </a>
    </div>
  );
}
