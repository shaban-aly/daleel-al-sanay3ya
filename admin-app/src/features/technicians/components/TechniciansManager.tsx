"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus } from "lucide-react";
import { Input, Button, Pagination } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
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

const PAGE_SIZE = 15;

export const TechniciansManager: React.FC<TechniciansManagerProps> = ({
  initialTechnicians,
  categories,
  areas,
}) => {
  const router = useRouter();
  const {
    getParam,
    setParam,
    openModal,
    closeModal,
    activeModal,
    activeId,
  } = useUrlState();

  const rawTab = getParam("tab");
  const activeTab: TabType = (
    ["all", "pending", "approved", "rejected"].includes(rawTab)
      ? rawTab
      : "all"
  ) as TabType;

  const urlQ = getParam("q");
  const [searchQuery, setSearchQuery] = React.useState(urlQ);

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

  // مزامنة حالة البحث مع الرابط (URL State)
  const [prevUrlQ, setPrevUrlQ] = React.useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchQuery(urlQ);
  }

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlQ) {
        setParam("q", searchQuery.trim() || null);
        setParam("page", null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParam]);

  // استنتاج الصنايعي المحدد للمودالات عبر المعرف في الرابط
  const verificationModalTech = React.useMemo<TechnicianListItem | null>(() => {
    if (activeModal === "verify" && activeId) {
      return technicians.find((t) => t.id === activeId) || null;
    }
    return null;
  }, [activeModal, activeId, technicians]);

  const extendModalTech = React.useMemo<TechnicianListItem | null>(() => {
    if (activeModal === "extend" && activeId) {
      return technicians.find((t) => t.id === activeId) || null;
    }
    return null;
  }, [activeModal, activeId, technicians]);

  const isAddModalOpen = activeModal === "add";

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
    closeModal();
    router.refresh();
    setFeedback({
      type: "success",
      message: `تمت إضافة الصنايعي (${newTech.fullName}) بنجاح وتفعيل حسابه واشتراكه.`,
    });
  };

  const handleTabChange = (tab: TabType) => {
    setParam("tab", tab === "all" ? null : tab);
    setParam("page", null);
  };

  // تقسيم الصفحات (Pagination)
  const urlPage = Number(getParam("page")) || 1;
  const totalPages = Math.ceil(filteredTechnicians.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(urlPage, totalPages || 1));
  const paginatedTechnicians = React.useMemo(() => {
    return filteredTechnicians.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
    );
  }, [filteredTechnicians, currentPage]);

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
          onTabChange={handleTabChange}
          counts={counts}
        />

        <div className="flex items-center gap-2 flex-col sm:flex-row w-full lg:w-auto">
          <div className="w-full sm:w-64">
            <Input
              icon={<Search className="size-4" />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الهاتف، المهنة…"
              aria-label="البحث في قائمة الصنايعية"
              className="text-xs min-h-11"
            />
          </div>

          <Button
            variant="primary"
            onClick={() => openModal("add")}
            icon={<UserPlus className="size-4 shrink-0" aria-hidden="true" />}
            className="min-h-10 text-xs px-4 whitespace-nowrap w-full sm:w-auto"
          >
            إضافة صنايعي
          </Button>
        </div>
      </div>

      {/* جدول / كروت الصنايعية */}
      <TechniciansTable
        technicians={paginatedTechnicians}
        onOpenVerification={(tech) => openModal("verify", tech.id)}
        onOpenExtend={(tech) => openModal("extend", tech.id)}
        onToggleActive={handleToggleActive}
        isProcessing={isProcessing}
      />

      {/* باجنيشن الانتقال بين الصفحات */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredTechnicians.length}
        pageSize={PAGE_SIZE}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      {/* نافذة فحص البطاقة والتوثيق */}
      <VerificationModal
        isOpen={activeModal === "verify" && Boolean(verificationModalTech)}
        onClose={closeModal}
        technician={verificationModalTech}
        onApprove={(tech) => handleApprove(tech, closeModal)}
        onReject={(tech, reason) => handleReject(tech, reason, closeModal)}
        isProcessing={isProcessing}
      />

      {/* نافذة تمديد الاشتراك */}
      <ExtendSubscriptionModal
        isOpen={activeModal === "extend" && Boolean(extendModalTech)}
        onClose={closeModal}
        technician={extendModalTech}
        onConfirmExtend={(tech, days) =>
          handleExtendSubscription(tech, days, closeModal)
        }
        isProcessing={isProcessing}
      />

      {/* نافذة إضافة صنايعي جديد إدارياً */}
      <AddTechnicianModal
        isOpen={isAddModalOpen}
        onClose={closeModal}
        categories={categories}
        areas={areas}
        onSuccess={handleTechnicianAdded}
      />
    </div>
  );
};
