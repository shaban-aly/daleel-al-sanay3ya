"use client";

import * as React from "react";
import {
  Phone,
  MessageSquare,
  Sparkles,
  BadgeCheck,
  AlertTriangle,
  SlidersHorizontal,
  ChevronDown,
  Star,
} from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { cn, formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import { TechnicianRowActions } from "./TechnicianRowActions";
import { TechnicianDaysStatus } from "./TechnicianDaysStatus";
import {
  DEFAULT_EXPIRING_SOON_DAYS,
  isTechnicianExpiringSoon,
} from "../utils";
import type { TechnicianListItem } from "../types";

export interface TechniciansCardsProps {
  technicians: TechnicianListItem[];
  duplicatePhoneIds: Set<string>;
  expiringSoonDays?: number;
  isGlobalContactOverrideEnabled?: boolean;
  onOpenEdit: (tech: TechnicianListItem) => void;
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenEngagement: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onOpenCancelSubscription: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  onToggleVerified: (tech: TechnicianListItem) => void;
  onToggleContactOverride: (tech: TechnicianListItem) => void;
  onMarkExpiryReminded: (tech: TechnicianListItem) => void;
  onOpenDelete: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

export const TechniciansCards: React.FC<TechniciansCardsProps> = ({
  technicians,
  duplicatePhoneIds,
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
  isGlobalContactOverrideEnabled = false,
  onOpenEdit,
  onOpenVerification,
  onOpenEngagement,
  onOpenExtend,
  onOpenCancelSubscription,
  onToggleActive,
  onToggleVerified,
  onToggleContactOverride,
  onMarkExpiryReminded,
  onOpenDelete,
  isProcessing,
}) => {
  const [expandedCardId, setExpandedCardId] = React.useState<string | null>(
    null
  );

  return (
    <div className="md:hidden space-y-3">
      {technicians.map((tech) => {
        const telUrl = formatTelUrl(tech.phone);
        const whatsappUrl = formatEgyptianWhatsAppUrl(
          tech.whatsapp || tech.phone
        );
        const isAdminManaged = tech.user_id === null;
        const isDuplicatePhone = duplicatePhoneIds.has(tech.id);
        const isExpanded = expandedCardId === tech.id;
        const contextBadge =
          tech.verification_status === "pending"
            ? "اعتماد معلق"
            : isTechnicianExpiringSoon(tech, expiringSoonDays)
              ? "تذكير متاح"
              : null;

        return (
          <div
            key={tech.id}
            className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar className="size-10 border border-border shrink-0">
                  {tech.full_avatar_url && (
                    <AvatarImage
                      src={tech.full_avatar_url}
                      alt={tech.full_name}
                    />
                  )}
                  <AvatarFallback className="bg-accent/15 text-accent">
                    {tech.full_name.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="font-bold text-foreground text-sm">
                      {tech.full_name}
                    </h4>
                    {isAdminManaged && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-accent/15 text-accent border border-accent/20">
                        <Sparkles className="size-2.5 shrink-0" aria-hidden="true" />
                        <span>مُضاف من الإدارة</span>
                      </span>
                    )}
                    {isDuplicatePhone && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-warning text-on-warning">
                        <AlertTriangle
                          className="size-2.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>رقم مكرر</span>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    {tech.category_name} — {tech.area_name}
                  </span>
                  {tech.reviews_count > 0 && tech.avg_rating > 0 && (
                    <div className="flex items-center gap-1 text-xs mt-1">
                      <Star className="size-3.5 text-warning fill-warning shrink-0" aria-hidden="true" />
                      <span dir="ltr" className="tabular-nums font-bold text-foreground">
                        {tech.avg_rating.toFixed(1)}
                      </span>
                      <span dir="ltr" className="tabular-nums text-muted-foreground">
                        ({tech.reviews_count})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                <Badge variant={tech.verification_status}>
                  {tech.verification_status === "approved"
                    ? "حساب معتمد"
                    : undefined}
                </Badge>
                {tech.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-accent text-on-accent">
                    <BadgeCheck className="size-3 shrink-0" aria-hidden="true" />
                    <span>موثق</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs py-2 border-y border-border">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">صلاحية الاشتراك:</span>
                <span className="font-semibold">
                  <TechnicianDaysStatus
                    tech={tech}
                    expiringSoonDays={expiringSoonDays}
                  />
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  tech.is_active
                    ? "bg-action text-on-action border-transparent"
                    : "bg-elevated text-muted-foreground border-border-strong"
                }`}
              >
                {tech.is_active ? "نشط" : "معطل"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-foreground">
              <a
                href={telUrl || `tel:${tech.phone}`}
                className="min-h-11 px-2.5 rounded-lg font-mono tabular-nums inline-flex items-center gap-1.5 text-foreground hover:text-accent hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                dir="ltr"
              >
                <Phone className="size-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>{tech.phone}</span>
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-11 px-3 rounded-lg bg-action text-on-action hover:opacity-90 inline-flex items-center gap-1.5 font-semibold transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>واتساب</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setExpandedCardId((prev) => (prev === tech.id ? null : tech.id))
              }
              aria-expanded={isExpanded}
              aria-controls={`tech-actions-${tech.id}`}
              className="w-full min-h-11 px-3 py-2 rounded-lg border border-border bg-elevated hover:bg-popover text-xs font-semibold text-foreground flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal
                  className="size-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <span>إجراءات الصنايعي</span>
              </span>

              <span className="inline-flex items-center gap-2">
                {!isExpanded && contextBadge && (
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-warning text-on-warning">
                    {contextBadge}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground shrink-0 transition-transform duration-150 motion-reduce:transition-none",
                    isExpanded && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </span>
            </button>

            {isExpanded && (
              <div
                id={`tech-actions-${tech.id}`}
                role="region"
                aria-label={`إجراءات ${tech.full_name}`}
              >
                <TechnicianRowActions
                  tech={tech}
                  layout="card"
                  expiringSoonDays={expiringSoonDays}
                  isGlobalContactOverrideEnabled={isGlobalContactOverrideEnabled}
                  onOpenEdit={onOpenEdit}
                  onOpenVerification={onOpenVerification}
                  onOpenEngagement={onOpenEngagement}
                  onOpenExtend={onOpenExtend}
                  onOpenCancelSubscription={onOpenCancelSubscription}
                  onToggleActive={onToggleActive}
                  onToggleVerified={onToggleVerified}
                  onToggleContactOverride={onToggleContactOverride}
                  onMarkExpiryReminded={onMarkExpiryReminded}
                  onOpenDelete={onOpenDelete}
                  isProcessing={isProcessing}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
