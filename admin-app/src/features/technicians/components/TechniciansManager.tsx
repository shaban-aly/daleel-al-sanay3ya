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
import { TechnicianEngagementModal } from "./TechnicianEngagementModal";
import { ConfirmDeleteUnclaimedModal } from "./ConfirmDeleteUnclaimedModal";
import { ExpiringWarningBanner } from "./ExpiringWarningBanner";
import { TechnicianStatsTabs, type TabType } from "./TechnicianStatsTabs";
import { TechnicianFeedbackBanner } from "./TechnicianFeedbackBanner";
import { useTechnicianActions } from "./useTechnicianActions";
import type { TechnicianListItem } from "../types";
import {
  computeDuplicatePhoneIds,
  isSameCairoDay,
  isTechnicianExpiringSoon,
} from "../utils";
import type { Category, Area } from "@/features/taxonomy";

export interface TechniciansManagerProps {
  initialTechnicians: TechnicianListItem[];
  categories: Category[];
  areas: Area[];
}

const PAGE_SIZE = 15;
const VALID_TABS: readonly string[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "expiring",
];

export const TechniciansManager: React.FC<TechniciansManagerProps> = ({
  initialTechnicians,
  categories,
  areas,
}) => {
  const router = useRouter();
  const {
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal,
    activeId,
  } = useUrlState();

  const rawTab = getParam("tab");
  const activeTab: TabType = (
    VALID_TABS.includes(rawTab) ? rawTab : "all"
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
    handleToggleVerified,
    handleMarkExpiryReminded,
    handleDeleteUnclaimed,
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
        setParams({ q: searchQuery.trim() || null, page: null });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParams]);

  // استنتاج الصنايعي المحدد للمودالات عبر المعرف في الرابط
  const activeTech = React.useMemo<TechnicianListItem | null>(() => {
    if (!activeId) return null;
    return technicians.find((t) => t.id === activeId) || null;
  }, [activeId, technicians]);

  const verificationModalTech = activeModal === "verify" ? activeTech : null;
  const extendModalTech = activeModal === "extend" ? activeTech : null;
  const engagementModalTech = activeModal === "engagement" ? activeTech : null;
  const deleteModalTech =
    activeModal === "delete" && activeTech?.user_id === null ? activeTech : null;
  const isAddModalOpen = activeModal === "add";

  // إحصائيات التبويبات والأرقام المكررة والتذكيرات
  const counts = React.useMemo(
    () => ({
      all: technicians.length,
      pending: technicians.filter((t) => t.verification_status === "pending")
        .length,
      approved: technicians.filter((t) => t.verification_status === "approved")
        .length,
      rejected: technicians.filter((t) => t.verification_status === "rejected")
        .length,
      expiring: technicians.filter(isTechnicianExpiringSoon).length,
    }),
    [technicians]
  );

  const duplicatePhoneIds = React.useMemo(
    () => computeDuplicatePhoneIds(technicians),
    [technicians]
  );

  const remindedTodayCount = React.useMemo(
    () =>
      technicians.filter((t) => isSameCairoDay(t.last_expiry_reminder_at))
        .length,
    [technicians]
  );

  // تصفية البيانات بحسب التبويب والبحث
  const filteredTechnicians = React.useMemo(() => {
    return technicians.filter((tech) => {
      if (activeTab === "expiring") {
        if (!isTechnicianExpiringSoon(tech)) return false;
      } else if (
        activeTab !== "all" &&
        tech.verification_status !== activeTab
      ) {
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
    setParams({ tab: tab === "all" ? null : tab, page: null });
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

      {/* تنبيه الحد اليومي لرسائل واتساب في تبويب قارب على الانتهاء */}
      {activeTab === "expiring" && (
        <ExpiringWarningBanner
          expiringCount={counts.expiring}
          remindedTodayCount={remindedTodayCount}
        />
      )}

      {/* جدول / كروت الصنايعية */}
      <TechniciansTable
        technicians={paginatedTechnicians}
        duplicatePhoneIds={duplicatePhoneIds}
        onOpenVerification={(tech) => openModal("verify", tech.id)}
        onOpenEngagement={(tech) => openModal("engagement", tech.id)}
        onOpenExtend={(tech) => openModal("extend", tech.id)}
        onToggleActive={handleToggleActive}
        onToggleVerified={handleToggleVerified}
        onMarkExpiryReminded={handleMarkExpiryReminded}
        onOpenDeleteUnclaimed={(tech) => openModal("delete", tech.id)}
        isProcessing={isProcessing}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredTechnicians.length}
        pageSize={PAGE_SIZE}
        onPageChange={(p) => setParam("page", p > 1 ? String(p) : null)}
        showFirstLast={true}
      />

      <VerificationModal
        isOpen={activeModal === "verify" && Boolean(verificationModalTech)}
        onClose={closeModal}
        technician={verificationModalTech}
        onApprove={(tech) => handleApprove(tech, closeModal)}
        onReject={(tech, reason) => handleReject(tech, reason, closeModal)}
        onToggleVerified={handleToggleVerified}
        isProcessing={isProcessing}
      />

      <ExtendSubscriptionModal
        isOpen={activeModal === "extend" && Boolean(extendModalTech)}
        onClose={closeModal}
        technician={extendModalTech}
        onConfirmExtend={(tech, days) =>
          handleExtendSubscription(tech, days, closeModal)
        }
        isProcessing={isProcessing}
      />

      <TechnicianEngagementModal
        isOpen={activeModal === "engagement" && Boolean(engagementModalTech)}
        onClose={closeModal}
        technician={engagementModalTech}
      />

      <ConfirmDeleteUnclaimedModal
        isOpen={activeModal === "delete" && Boolean(deleteModalTech)}
        onClose={closeModal}
        technician={deleteModalTech}
        onConfirmDelete={(tech) => handleDeleteUnclaimed(tech, closeModal)}
        isProcessing={isProcessing}
      />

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
