import { MessageCircle } from "lucide-react";
import { getAdminContact } from "@/lib/constants";

export function FloatingWhatsAppButton() {
  const adminContact = getAdminContact();

  return (
    <div className="fixed bottom-20 md:bottom-6 end-4 sm:end-6 z-40">
      <a
        href={adminContact.whatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل مع إدارة دليل الصنايعية عبر واتساب"
        className="group relative flex size-12 sm:size-14 items-center justify-center rounded-full bg-action text-on-action shadow-[var(--card-shadow)] hover:opacity-95 active:scale-95 transition-all select-none"
      >
        {/* حلقة نبض خفيفة */}
        <span
          className="absolute -inset-1 rounded-full bg-action/40 animate-ping pointer-events-none opacity-75"
          aria-hidden="true"
        />

        <MessageCircle
          className="relative size-6 sm:size-7 shrink-0 transition-transform group-hover:scale-110"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </a>
    </div>
  );
}
