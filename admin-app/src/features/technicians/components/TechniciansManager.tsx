"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpLeft, UserCog } from "lucide-react";
import { useModalError } from "@/lib/hooks";
import { Pagination } from "@/components/ui";
import { TechniciansTable } from "./TechniciansTable";
import { TechniciansModals } from "./TechniciansModals";
import { TechniciansToolbar } from "./TechniciansToolbar";
import { ExpiringWarningBanner } from "./ExpiringWarningBanner";
import { TechnicianFeedbackBanner } from "./TechnicianFeedbackBanner";
import { useTechnicianActions } from "./useTechnicianActions";
import { useTechnicianFilters } from "./useTechnicianFilters";
import type { TechnicianListItem } from "../types";
import {
  DEFAULT_EXPIRING_SOON_DAYS,
  computeDuplicatePhoneIds,
  isSameCairoDay,
} from "../utils";
import type { Category, Area } from "@/features/taxonomy";

export interface TechniciansManagerProps {
  initialTechnicians: TechnicianListItem[];
  categories: Category[];
  areas: Area[];
  expiringSoonDays?: number;
  isGlobalContactOverrideEnabled?: boolean;
  initialTab?: string;
  initialCategory?: string;
  initialArea?: string;
  initialSub?: string;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string;
  initialModalId?: string;
}

export const TechniciansManager: React.FC<TechniciansManagerProps> = ({
  initialTechnicians,
  categories,
  areas,
  expiringSoonDays = DEFAULT_EXPIRING_SOON_DAYS,
  isGlobalContactOverrideEnabled = false,
  initialTab,
  initialCategory,
  initialArea,
  initialSub,
  initialQuery,
  initialPage,
  initialModal,
  initialModalId,
}) => {
  const router = useRouter();
  const {
    technicians,
    isProcessing,
    feedback,
    setFeedback,
    handleApprove,
    handleReject,
    handleExtendSubscription,
    handleCancelSubscription,
    handleToggleActive,
    handleToggleVerified,
    handleToggleContactOverride,
    handleMarkExpiryReminded,
    handleDeleteTechnician,
    handleUpdateTechnician,
  } = useTechnicianActions(initialTechnicians, categories, areas);

  const filters = useTechnicianFilters(technicians, categories, areas, {
    expiringSoonDays,
    initialTab,
    initialCategory,
    initialArea,
    initialSub,
    initialQuery,
    initialPage,
    initialModal,
    initialModalId,
  });
  const { modalError, setModalError } = useModalError(
    filters.activeModal,
    filters.activeId
  );

  const handleCloseModal = React.useCallback(() => {
    setModalError(null);
    filters.closeModal();
  }, [setModalError, filters]);

  const handleModalActionSuccess = React.useCallback(() => {
    setModalError(null);
    filters.closeModal();
    router.refresh();
  }, [setModalError, filters, router]);

  const activeTech = React.useMemo<TechnicianListItem | null>(() => {
    if (!filters.activeId) return null;
    return technicians.find((t) => t.id === filters.activeId) || null;
  }, [filters.activeId, technicians]);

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

  const handleTechnicianAdded = (newTech: { id: string; fullName: string }) => {
    filters.closeModal();
    router.refresh();
    setFeedback({
      type: "success",
      message: `تمت إضافة الصنايعي (${newTech.fullName}) بنجاح وتفعيل حسابه واشتراكه.`,
    });
  };

  return (
    <div className="space-y-4">
      <TechnicianFeedbackBanner
        feedback={feedback}
        onClose={() => setFeedback(null)}
      />

      <TechniciansToolbar
        activeTab={filters.activeTab}
        onTabChange={filters.handleTabChange}
        counts={filters.counts}
        searchQuery={filters.searchQuery}
        onSearchChange={filters.setSearchQuery}
        onClearSearch={filters.handleClearSearch}
        categoryFilter={filters.activeCategoryId}
        onCategoryChange={filters.handleCategoryChange}
        areaFilter={filters.activeAreaId}
        onAreaChange={filters.handleAreaChange}
        subFilter={filters.activeSub}
        onSubChange={filters.handleSubChange}
        filterCategories={filters.filterCategories}
        filterAreas={filters.filterAreas}
        hasActiveFilters={filters.hasActiveFilters}
        onClearFilters={filters.handleClearFilters}
        onOpenAddModal={() => filters.openModal("add")}
        filteredCount={filters.filteredTechnicians.length}
        totalCount={technicians.length}
      />

      {/* تنبيه الحد اليومي لرسائل واتساب في تبويب قارب على الانتهاء */}
      {filters.activeTab === "expiring" && (
        <ExpiringWarningBanner
          expiringCount={filters.counts.expiring}
          remindedTodayCount={remindedTodayCount}
          expiringSoonDays={expiringSoonDays}
        />
      )}

      {/* رابط سريع لحسابات الصنايعية المسجلة دون تأكيد البريد أو إكمال البيانات */}
      {filters.activeTab === "pending" && (
        <div className="rounded-xl border border-border bg-elevated/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <UserCog className="size-4 text-accent shrink-0" aria-hidden="true" />
            <p className="text-foreground">
              هل تبحث عن صنايعي سجّل حساباً ولم يؤكد بريده الإلكتروني أو لم يكمل خطوة رفع البطاقة؟
            </p>
          </div>
          <Link
            href="/users?status=auth_pending"
            className="inline-flex items-center gap-1.5 font-bold text-accent hover:underline shrink-0 self-start sm:self-center"
          >
            <span>عرض الحسابات بانتظار الإكمال</span>
            <ArrowUpLeft className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* جدول / كروت الصنايعية */}
      <TechniciansTable
        technicians={filters.paginatedTechnicians}
        duplicatePhoneIds={duplicatePhoneIds}
        expiringSoonDays={expiringSoonDays}
        isGlobalContactOverrideEnabled={isGlobalContactOverrideEnabled}
        hasActiveFilters={filters.hasActiveFilters}
        onClearFilters={filters.handleClearFilters}
        onOpenEdit={(tech) => filters.openModal("edit", tech.id)}
        onOpenVerification={(tech) => filters.openModal("verify", tech.id)}
        onOpenEngagement={(tech) => filters.openModal("engagement", tech.id)}
        onOpenExtend={(tech) => filters.openModal("extend", tech.id)}
        onOpenCancelSubscription={(tech) =>
          filters.openModal("cancel-sub", tech.id)
        }
        onToggleActive={handleToggleActive}
        onToggleVerified={handleToggleVerified}
        onToggleContactOverride={handleToggleContactOverride}
        onMarkExpiryReminded={handleMarkExpiryReminded}
        onOpenDelete={(tech) => filters.openModal("delete", tech.id)}
        isProcessing={isProcessing}
      />

      <Pagination
        currentPage={filters.currentPage}
        totalPages={filters.totalPages}
        totalItems={filters.filteredTechnicians.length}
        pageSize={filters.pageSize}
        onPageChange={filters.handlePageChange}
        showFirstLast={true}
      />

      <TechniciansModals
        activeModal={filters.activeModal}
        activeTech={activeTech}
        categories={categories}
        areas={areas}
        isProcessing={isProcessing}
        modalError={modalError}
        onClearError={() => setModalError(null)}
        onClose={handleCloseModal}
        onApprove={(tech) => {
          setModalError(null);
          return handleApprove(tech, handleModalActionSuccess, setModalError);
        }}
        onReject={(tech, reason) => {
          setModalError(null);
          return handleReject(tech, reason, handleModalActionSuccess, setModalError);
        }}
        onToggleVerified={async (tech) => {
          setModalError(null);
          await handleToggleVerified(tech, setModalError);
        }}
        onExtendSubscription={(tech, days) => {
          setModalError(null);
          return handleExtendSubscription(
            tech,
            days,
            handleModalActionSuccess,
            setModalError
          );
        }}
        onCancelSubscription={(tech, adminNote) => {
          setModalError(null);
          return handleCancelSubscription(
            tech,
            adminNote,
            handleModalActionSuccess,
            setModalError
          );
        }}
        onDeleteTechnician={(tech) => {
          setModalError(null);
          return handleDeleteTechnician(
            tech,
            handleModalActionSuccess,
            setModalError
          );
        }}
        onTechnicianAdded={handleTechnicianAdded}
        onUpdateTechnician={(tech, payload) =>
          handleUpdateTechnician(tech, payload, handleModalActionSuccess)
        }
      />
    </div>
  );
};
