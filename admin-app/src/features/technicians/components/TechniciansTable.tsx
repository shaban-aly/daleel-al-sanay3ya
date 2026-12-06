"use client";

import * as React from "react";
import {
  Phone,
  MessageSquare,
  AlertCircle,
  Clock,
  CheckCircle2,
  Sparkles,
  BadgeCheck,
  AlertTriangle,
  RotateCcw,
  Star,
} from "lucide-react";
import {
  Badge,
  Avatar,
  AvatarImage,
  AvatarFallback,
  Button,
} from "@/components/ui";
import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";
import { TechniciansCards } from "./TechniciansCards";
import { TechnicianRowActions } from "./TechnicianRowActions";
import { TechnicianDaysStatus } from "./TechnicianDaysStatus";
import { DEFAULT_EXPIRING_SOON_DAYS } from "../utils";
import type { TechnicianListItem } from "../types";

export interface TechniciansTableProps {
  technicians: TechnicianListItem[];
  duplicatePhoneIds: Set<string>;
  expiringSoonDays?: number;
  isGlobalContactOverrideEnabled?: boolean;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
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

export const TechniciansTable: React.FC<TechniciansTableProps> = ({
  technicians,
  duplicatePhoneIds,
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
  isGlobalContactOverrideEnabled = false,
  hasActiveFilters = false,
  onClearFilters,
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
  if (technicians.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center space-y-3">
        <AlertCircle
          className="size-10 text-muted-foreground mx-auto"
          aria-hidden="true"
        />
        <h3 className="text-base font-bold text-foreground">
          لا يوجد صنايعية في هذه القائمة
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          لم يتم العثور على أي نتائج مطابقة لمعايير البحث والفلترة المحددة.
        </p>
        {hasActiveFilters && onClearFilters && (
          <Button
            type="button"
            variant="secondary"
            onClick={onClearFilters}
            icon={<RotateCcw className="size-4 shrink-0" aria-hidden="true" />}
            className="min-h-11 text-xs px-4 mx-auto"
          >
            مسح الفلاتر
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden md:block overflow-x-auto bg-card border border-border rounded-xl shadow-xs">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border bg-elevated/50 text-xs font-bold text-muted-foreground">
              <th scope="col" className="py-3 px-4">الصنايعي</th>
              <th scope="col" className="py-3 px-4">المهنة والمنطقة</th>
              <th scope="col" className="py-3 px-4">حالة الاعتماد والتوثيق</th>
              <th scope="col" className="py-3 px-4">صلاحية الاشتراك</th>
              <th scope="col" className="py-3 px-4">حالة الحساب</th>
              <th scope="col" className="py-3 px-4 text-end">إجراءات سريعة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {technicians.map((tech) => {
              const telUrl = formatTelUrl(tech.phone);
              const whatsappUrl = formatEgyptianWhatsAppUrl(
                tech.whatsapp || tech.phone
              );
              const isAdminManaged = tech.user_id === null;
              const isDuplicatePhone = duplicatePhoneIds.has(tech.id);

              return (
                <tr
                  key={tech.id}
                  className="hover:bg-elevated/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10 border border-border">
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
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-foreground">
                            {tech.full_name}
                          </span>
                          {isAdminManaged && (
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-accent/15 text-accent border border-accent/20">
                              <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                              <span>مُضاف من الإدارة</span>
                            </span>
                          )}
                          {isDuplicatePhone && (
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold bg-warning text-on-warning">
                              <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                              <span>رقم مكرر</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <a
                            href={telUrl || `tel:${tech.phone}`}
                            className="font-mono tabular-nums flex items-center gap-1 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                            dir="ltr"
                          >
                            <Phone className="size-3 shrink-0" aria-hidden="true" />
                            <span>{tech.phone}</span>
                          </a>
                          {whatsappUrl && (
                            <>
                              <span aria-hidden="true">•</span>
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`محادثة واتساب مع ${tech.full_name}`}
                                className="inline-flex items-center gap-1 bg-action text-on-action px-2 py-0.5 rounded-md font-semibold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                title="محادثة واتساب"
                              >
                                <MessageSquare className="size-3 shrink-0" aria-hidden="true" />
                              </a>
                            </>
                          )}
                        </div>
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
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">{tech.category_name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{tech.area_name}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex flex-col items-start gap-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant={tech.verification_status}>
                          {tech.verification_status === "approved" ? "حساب معتمد" : undefined}
                        </Badge>
                        {tech.is_verified && (
                          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-accent text-on-accent">
                            <BadgeCheck className="size-3 shrink-0" aria-hidden="true" />
                            <span>موثق</span>
                          </span>
                        )}
                      </div>
                      {tech.verification_status === "rejected" && tech.rejection_reason && (
                        <span
                          className="text-[11px] bg-danger/15 border border-danger/30 text-foreground px-2 py-0.5 rounded-full max-w-[160px] truncate block"
                          title={tech.rejection_reason}
                        >
                          {tech.rejection_reason}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {tech.is_subscription_active ? (
                        <CheckCircle2 className="size-3.5 text-action shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                      )}
                      <TechnicianDaysStatus
                        tech={tech}
                        expiringSoonDays={expiringSoonDays}
                      />
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${
                        tech.is_active
                          ? "bg-action text-on-action border-transparent"
                          : "bg-elevated text-muted-foreground border-border-strong"
                      }`}
                    >
                      {tech.is_active ? "نشط" : "معطل"}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-end">
                    <TechnicianRowActions
                      tech={tech}
                      layout="table"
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <TechniciansCards
        technicians={technicians}
        duplicatePhoneIds={duplicatePhoneIds}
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
  );
};
