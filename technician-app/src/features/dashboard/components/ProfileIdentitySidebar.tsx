import { Lock } from "lucide-react";
import { Card, WhatsAppIcon } from "@/components/ui";
import { ADMIN_WHATSAPP_NUMBER } from "@/lib/constants";
import { formatEgyptianWhatsAppUrl, sanitizePhoneNumber } from "@/lib/utils";
import type { TechnicianProfile } from "../types";
import { ProfileAvatarPicker } from "./ProfileAvatarPicker";

export interface ProfileIdentitySidebarProps {
  profile: TechnicianProfile;
  isApproved: boolean;
  isPending: boolean;
  avatarError?: string;
  avatarResetKey?: number;
  avatarTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  adminWhatsapp?: string;
  onFileReady: (file: File | null) => void;
  onCompressingChange: (compressing: boolean) => void;
}

export function ProfileIdentitySidebar({
  profile,
  isApproved,
  isPending,
  avatarError,
  avatarResetKey = 0,
  avatarTriggerRef,
  adminWhatsapp = ADMIN_WHATSAPP_NUMBER,
  onFileReady,
  onCompressingChange,
}: ProfileIdentitySidebarProps) {
  const categoryName = profile.category?.name?.trim() || "غير محددة";
  const displayPhone = sanitizePhoneNumber(profile.phone ?? "") || "غير متاح";
  const fullName = profile.full_name?.trim() || "غير محدد";

  const lockedSupportUrl = isApproved
    ? formatEgyptianWhatsAppUrl(
        adminWhatsapp,
        `السلام عليكم، أنا الصنايعي ${fullName} (المهنة: ${categoryName} - رقم الهاتف: ${displayPhone})، وأرغب في طلب تعديل بياناتي المقفولة (الاسم أو المهنة) إلى:`
      )
    : "";

  return (
    <div className="lg:col-span-4 space-y-4">
      <Card className="p-4 md:p-5 space-y-3">
        <h2 className="text-base font-bold text-foreground text-center">
          الصورة الشخصية
        </h2>
        <ProfileAvatarPicker
          key={avatarResetKey}
          fullName={profile.full_name}
          currentAvatarPath={profile.avatar_url}
          disabled={isPending}
          error={avatarError}
          vertical
          triggerRef={avatarTriggerRef}
          onFileReady={onFileReady}
          onCompressingChange={onCompressingChange}
        />
      </Card>

      {isApproved && (
        <Card className="p-4 md:p-5 space-y-3 bg-elevated/60">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Lock
              className="size-4 shrink-0 text-muted-foreground"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>بيانات موثقة ومقفولة</span>
          </div>
          <div className="space-y-2.5 text-start">
            <div className="rounded-xl border border-border bg-card px-3 py-2.5">
              <p className="text-xs font-semibold text-muted-foreground">
                الاسم الكامل
              </p>
              <p className="text-sm font-bold text-foreground">
                {profile.full_name}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-3 py-2.5">
              <p className="text-xs font-semibold text-muted-foreground">
                المهنة / التخصص
              </p>
              <p className="text-sm font-bold text-foreground">
                {profile.category?.name ?? "غير محددة"}
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed text-start">
            تُقفل بيانات الاسم والمهنة تلقائياً بعد اعتماد البطاقة لضمان موثوقية الدليل.
          </p>
          {lockedSupportUrl && (
            <a
              href={lockedSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-popover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <WhatsAppIcon className="size-4 text-action-text" />
              <span>طلب تعديل عبر واتساب الإدارة</span>
            </a>
          )}
        </Card>
      )}
    </div>
  );
}
