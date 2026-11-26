"use client";

import * as React from "react";
import { Modal, Button } from "@/components/ui";
import { BarChart3, Eye, PhoneCall } from "lucide-react";
import type { TechnicianListItem } from "../types";

export interface TechnicianEngagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
}

export const TechnicianEngagementModal: React.FC<
  TechnicianEngagementModalProps
> = ({ isOpen, onClose, technician }) => {
  if (!technician) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2">
          <BarChart3 className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>إحصائيات تفاعل الصنايعي</span>
        </div>
      }
      description={`ملخص مشاهدات الملف ونقرات التواصل لـ: ${technician.full_name}`}
      footer={
        <div className="flex justify-end w-full">
          <Button type="button" variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-1 text-sm text-foreground">
        <div className="bg-elevated border border-border rounded-xl p-3.5 text-xs flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-sm text-foreground">
              {technician.full_name}
            </p>
            <p className="text-muted-foreground mt-0.5">
              {technician.category_name} — {technician.area_name}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-card border border-border text-muted-foreground">
            التقييمات:{" "}
            <span dir="ltr" className="tabular-nums text-foreground">
              {technician.reviews_count}
            </span>
          </span>
        </div>

        {/* آخر 30 يوماً */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-muted-foreground">
            خلال آخر{" "}
            <span dir="ltr" className="tabular-nums">
              30
            </span>{" "}
            يوماً
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card border border-border rounded-xl p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Eye className="size-4 text-chart-1 shrink-0" aria-hidden="true" />
                <span>المشاهدات</span>
              </div>
              <p className="text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {technician.views_30d.toLocaleString("en-US")}
                </span>
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <PhoneCall
                  className="size-4 text-chart-2 shrink-0"
                  aria-hidden="true"
                />
                <span>نقرات التواصل</span>
              </div>
              <p className="text-2xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {technician.contact_clicks_30d.toLocaleString("en-US")}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* الإجمالي الكلي */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-muted-foreground">
            الإجمالي التراكمي منذ التسجيل
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-elevated border border-border rounded-xl p-3.5 space-y-1">
              <span className="text-xs font-semibold text-muted-foreground block">
                إجمالي المشاهدات
              </span>
              <p className="text-xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {technician.total_views.toLocaleString("en-US")}
                </span>
              </p>
            </div>

            <div className="bg-elevated border border-border rounded-xl p-3.5 space-y-1">
              <span className="text-xs font-semibold text-muted-foreground block">
                إجمالي نقرات التواصل
              </span>
              <p className="text-xl font-extrabold text-foreground">
                <span dir="ltr" className="tabular-nums">
                  {technician.total_contact_clicks.toLocaleString("en-US")}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
