"use client";

import * as React from "react";
import {
  Phone,
  MessageSquare,
  Sparkles,
  BadgeCheck,
  AlertTriangle,
} from "lucide-react";
import { Badge, Avatar, AvatarImage, AvatarFallback } from "@/components/ui";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import { TechnicianRowActions } from "./TechnicianRowActions";
import { TechnicianDaysStatus } from "./TechnicianDaysStatus";
import type { TechnicianListItem } from "../types";

export interface TechniciansCardsProps {
  technicians: TechnicianListItem[];
  duplicatePhoneIds: Set<string>;
  onOpenEdit: (tech: TechnicianListItem) => void;
  onOpenVerification: (tech: TechnicianListItem) => void;
  onOpenEngagement: (tech: TechnicianListItem) => void;
  onOpenExtend: (tech: TechnicianListItem) => void;
  onToggleActive: (tech: TechnicianListItem) => void;
  onToggleVerified: (tech: TechnicianListItem) => void;
  onMarkExpiryReminded: (tech: TechnicianListItem) => void;
  onOpenDeleteUnclaimed: (tech: TechnicianListItem) => void;
  isProcessing: boolean;
}

export const TechniciansCards: React.FC<TechniciansCardsProps> = ({
  technicians,
  duplicatePhoneIds,
  onOpenEdit,
  onOpenVerification,
  onOpenEngagement,
  onOpenExtend,
  onToggleActive,
  onToggleVerified,
  onMarkExpiryReminded,
  onOpenDeleteUnclaimed,
  isProcessing,
}) => {
  return (
    <div className="md:hidden space-y-3">
      {technicians.map((tech) => {
        const telUrl = formatTelUrl(tech.phone);
        const whatsappUrl = formatEgyptianWhatsAppUrl(
          tech.whatsapp || tech.phone
        );
        const isAdminManaged = tech.user_id === null;
        const isDuplicatePhone = duplicatePhoneIds.has(tech.id);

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
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-warning/15 text-warning border border-warning/30">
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
                  <TechnicianDaysStatus tech={tech} />
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  tech.is_active
                    ? "bg-action/10 text-action border-action/20"
                    : "bg-elevated text-muted-foreground border-border-strong"
                }`}
              >
                {tech.is_active ? "نشط" : "معطل"}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <a
                href={telUrl || `tel:${tech.phone}`}
                className="font-mono tabular-nums flex items-center gap-1 hover:text-accent"
                dir="ltr"
              >
                <Phone className="size-3 text-accent shrink-0" aria-hidden="true" />
                <span>{tech.phone}</span>
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-action hover:underline flex items-center gap-1 font-mono"
                  dir="ltr"
                >
                  <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
                  <span>واتساب</span>
                </a>
              )}
            </div>

            <TechnicianRowActions
              tech={tech}
              layout="card"
              onOpenEdit={onOpenEdit}
              onOpenVerification={onOpenVerification}
              onOpenEngagement={onOpenEngagement}
              onOpenExtend={onOpenExtend}
              onToggleActive={onToggleActive}
              onToggleVerified={onToggleVerified}
              onMarkExpiryReminded={onMarkExpiryReminded}
              onOpenDeleteUnclaimed={onOpenDeleteUnclaimed}
              isProcessing={isProcessing}
            />
          </div>
        );
      })}
    </div>
  );
};
