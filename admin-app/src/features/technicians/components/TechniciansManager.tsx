"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus } from "lucide-react";
import { Input, Button } from "@/components/ui";
import { TechniciansTable } from "./TechniciansTable";
import { VerificationModal } from "./VerificationModal";
import { ExtendSubscriptionModal } from "./ExtendSubscriptionModal";
import { AddTechnicianModal } from "./AddTechnicianModal";
import { TechnicianStatsTabs, type TabType } from "./TechnicianStatsTabs";
import { TechnicianFeedbackBanner } from "./TechnicianFeedbackBanner";
import { useTechnicianActions } from "./useTechnicianActions";
import type { TechnicianListItem } from "../queries";
import type { Category, Area } from "@/features/taxonomy";

export interface TechniciansManagerProps {
  initialTechnicians: TechnicianListItem[];
  categories: Category[];
  areas: Area[];
}

export const TechniciansManager: React.FC<TechniciansManagerProps> = ({
  initialTechnicians,
  categories,
  areas,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<TabType>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const [verificationModalTech, setVerificationModalTech] =
    React.useState<TechnicianListItem | null>(null);
  const [extendModalTech, setExtendModalTech] =
    React.useState<TechnicianListItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);

  const {
    technicians,
    isProcessing,
    feedback,
    setFeedback,
    handleApprove,
    handleReject,
    handleExtendSubscription,
    handleToggleActive,
  } = useTechnicianActions(initialTechnicians);

  // إحصائيات التبويبات
  const counts = React.useMemo(() => {
    return {
      all: technicians.length,
      pending: technicians.filter((t) => t.verification_status === "pending").length,
      approved: technicians.filter((t) => t.verification_status === "approved").length,
      rejected: technicians.filter((t) => t.verification_status === "rejected").length,
    };
  }, [technicians]);

  // تصفية البيانات بحسب التبويب والبحث
  const filteredTechnicians = React.useMemo(() => {
    return technicians.filter((tech) => {
      if (activeTab !== "all" && tech.verification_status !== activeTab) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        tech.full_name.toLowerCase().includes(q) ||
        tech.phone.includes(q) ||
        tech.whatsapp.includes(q) ||
        tech.category_name.toLowerCase().includes(q) ||
        tech.area_name.toLowerCase().includes(q)
      );
    });
  }, [technicians, activeTab, searchQuery]);

  const handleTechnicianAdded = (newTech: { id: string; fullName: string }) => {
    router.refresh();
    setFeedback({
      type: "success",
      message: `تمت إضافة الصنايعي (${newTech.fullName}) بنجاح وتفعيل حسابه واشتراكه.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* رسالة التنبيه الإدارية */}
      <TechnicianFeedbackBanner
        feedback={feedback}
        onClose={() => setFeedback(null)}
      />

      {/* شريط التحكم: التبويبات والبحث وزر الإضافة */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border rounded-xl p-3 shadow-xs">
        <TechnicianStatsTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          counts={counts}
        />

        <div className="flex items-center gap-2 flex-col sm:flex-row w-full lg:w-auto">
          <div className="relative w-full sm:w-64">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الهاتف، المهنة…"
              aria-label="البحث في قائمة الصنايعية"
              className="text-xs min-h-10 pe-9"
            />
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
          </div>

          <Button
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<UserPlus className="size-4 shrink-0" aria-hidden="true" />}
            className="min-h-10 text-xs px-4 whitespace-nowrap w-full sm:w-auto"
          >
            إضافة صنايعي
          </Button>
        </div>
      </div>

      {/* جدول / كروت الصنايعية */}
      <TechniciansTable
        technicians={filteredTechnicians}
        onOpenVerification={(tech) => setVerificationModalTech(tech)}
        onOpenExtend={(tech) => setExtendModalTech(tech)}
        onToggleActive={handleToggleActive}
        isProcessing={isProcessing}
      />

      {/* نافذة فحص البطاقة والتوثيق */}
      <VerificationModal
        isOpen={Boolean(verificationModalTech)}
        onClose={() => setVerificationModalTech(null)}
        technician={verificationModalTech}
        onApprove={(tech) => handleApprove(tech, () => setVerificationModalTech(null))}
        onReject={(tech, reason) => handleReject(tech, reason, () => setVerificationModalTech(null))}
        isProcessing={isProcessing}
      />

      {/* نافذة تمديد الاشتراك */}
      <ExtendSubscriptionModal
        isOpen={Boolean(extendModalTech)}
        onClose={() => setExtendModalTech(null)}
        technician={extendModalTech}
        onConfirmExtend={(tech, days) => handleExtendSubscription(tech, days, () => setExtendModalTech(null))}
        isProcessing={isProcessing}
      />

      {/* نافذة إضافة صنايعي جديد إدارياً */}
      <AddTechnicianModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        categories={categories}
        areas={areas}
        onSuccess={handleTechnicianAdded}
      />
    </div>
  );
};
