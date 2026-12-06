"use client";

import * as React from "react";
import { useUrlState } from "@/lib/hooks";
import { normalizeDigits } from "@/lib/utils";
import type { Area, Category } from "@/features/taxonomy";
import type { SubscriptionStatusFilter, TechnicianListItem } from "../types";
import type { TabType } from "./TechnicianStatsTabs";
import {
  DEFAULT_EXPIRING_SOON_DAYS,
  getSubscriptionBadgeState,
  isTechnicianExpiringSoon,
} from "../utils";

const PAGE_SIZE = 15;
const VALID_TABS: readonly string[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "expiring",
];
const VALID_SUB_FILTERS: readonly SubscriptionStatusFilter[] = [
  "all",
  "active",
  "expiring",
  "expired",
  "none",
];

const emptySubscribe = () => () => {};

export interface InitialTechnicianFilterProps {
  expiringSoonDays?: number;
  initialTab?: string;
  initialCategory?: string;
  initialArea?: string;
  initialSub?: string;
  initialQuery?: string;
  initialPage?: number;
  initialModal?: string;
  initialModalId?: string;
}

function matchesSubscriptionFilter(
  tech: TechnicianListItem,
  subFilter: SubscriptionStatusFilter,
  expiringSoonDays: number
): boolean {
  if (subFilter === "all") return true;
  if (subFilter === "active") return tech.is_subscription_active;
  const badgeStatus = getSubscriptionBadgeState(tech, expiringSoonDays).status;
  return badgeStatus === subFilter;
}

export function useTechnicianFilters(
  technicians: TechnicianListItem[],
  categories: Category[],
  areas: Area[],
  initialProps: InitialTechnicianFilterProps = {}
) {
  const expiringSoonDays =
    initialProps.expiringSoonDays ?? DEFAULT_EXPIRING_SOON_DAYS;
  const {
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal: urlModal,
    activeId: urlId,
  } = useUrlState();

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawTab = isHydrated
    ? getParam("tab")
    : (initialProps.initialTab ?? getParam("tab"));
  const activeTab: TabType = (
    VALID_TABS.includes(rawTab) ? rawTab : "all"
  ) as TabType;

  const urlCategory = isHydrated
    ? getParam("category")
    : (initialProps.initialCategory ?? getParam("category"));
  const urlArea = isHydrated
    ? getParam("area")
    : (initialProps.initialArea ?? getParam("area"));

  const rawSub = (
    isHydrated
      ? getParam("sub")
      : (initialProps.initialSub ?? getParam("sub"))
  ) as SubscriptionStatusFilter;
  const activeSub: SubscriptionStatusFilter = VALID_SUB_FILTERS.includes(rawSub)
    ? rawSub
    : "all";

  const urlQ = isHydrated
    ? getParam("q")
    : (initialProps.initialQuery ?? getParam("q"));
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;

  React.useEffect(() => {
    if (draftQuery === null) return;
    const timer = setTimeout(() => {
      const trimmed = draftQuery.trim() || null;
      if (trimmed !== (urlQ || null)) {
        setParams({ q: trimmed, page: null });
      }
      setDraftQuery(null);
    }, 300);
    return () => clearTimeout(timer);
  }, [draftQuery, urlQ, setParams]);

  // المهن والمناطق المتاحة للتصفية: النشطة + أي عنصر معطل مرتبط بصنايعي حالي
  const filterCategories = React.useMemo(() => {
    const usedIds = new Set(technicians.map((t) => t.category_id));
    return categories.filter((c) => c.is_active || usedIds.has(c.id));
  }, [categories, technicians]);

  const filterAreas = React.useMemo(() => {
    const usedIds = new Set(technicians.map((t) => t.area_id));
    return areas.filter((a) => a.is_active || usedIds.has(a.id));
  }, [areas, technicians]);

  const activeCategoryId = React.useMemo(
    () =>
      urlCategory && filterCategories.some((c) => c.id === urlCategory)
        ? urlCategory
        : "all",
    [urlCategory, filterCategories]
  );

  const activeAreaId = React.useMemo(
    () =>
      urlArea && filterAreas.some((a) => a.id === urlArea) ? urlArea : "all",
    [urlArea, filterAreas]
  );

  const hasActiveFilters =
    activeCategoryId !== "all" ||
    activeAreaId !== "all" ||
    activeSub !== "all" ||
    searchQuery.trim() !== "";

  // تصفية أولية بحسب المهنة والمنطقة وحالة الاشتراك ونص البحث لتحديث عدادات التبويبات ديناميكياً
  const scopedTechnicians = React.useMemo(() => {
    const q = normalizeDigits(searchQuery).toLowerCase().trim();
    return technicians.filter((tech) => {
      if (activeCategoryId !== "all" && tech.category_id !== activeCategoryId) {
        return false;
      }
      if (activeAreaId !== "all" && tech.area_id !== activeAreaId) {
        return false;
      }
      if (!matchesSubscriptionFilter(tech, activeSub, expiringSoonDays)) {
        return false;
      }
      if (!q) return true;
      return (
        tech.full_name.toLowerCase().includes(q) ||
        normalizeDigits(tech.phone).includes(q) ||
        normalizeDigits(tech.whatsapp).includes(q) ||
        tech.category_name.toLowerCase().includes(q) ||
        tech.area_name.toLowerCase().includes(q)
      );
    });
  }, [
    technicians,
    activeCategoryId,
    activeAreaId,
    activeSub,
    expiringSoonDays,
    searchQuery,
  ]);

  const counts = React.useMemo(
    () => ({
      all: scopedTechnicians.length,
      pending: scopedTechnicians.filter((t) => t.verification_status === "pending")
        .length,
      approved: scopedTechnicians.filter(
        (t) => t.verification_status === "approved"
      ).length,
      rejected: scopedTechnicians.filter(
        (t) => t.verification_status === "rejected"
      ).length,
      expiring: scopedTechnicians.filter((t) =>
        isTechnicianExpiringSoon(t, expiringSoonDays)
      ).length,
    }),
    [scopedTechnicians, expiringSoonDays]
  );

  const filteredTechnicians = React.useMemo(() => {
    if (activeTab === "all") return scopedTechnicians;
    if (activeTab === "expiring") {
      return scopedTechnicians.filter((t) =>
        isTechnicianExpiringSoon(t, expiringSoonDays)
      );
    }
    return scopedTechnicians.filter(
      (tech) => tech.verification_status === activeTab
    );
  }, [scopedTechnicians, activeTab, expiringSoonDays]);

  const urlPage =
    Number(
      isHydrated
        ? getParam("page")
        : initialProps.initialPage
          ? String(initialProps.initialPage)
          : getParam("page")
    ) || 1;
  const totalPages = Math.ceil(filteredTechnicians.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(urlPage, totalPages || 1));
  const paginatedTechnicians = React.useMemo(() => {
    return filteredTechnicians.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
    );
  }, [filteredTechnicians, currentPage]);

  const activeModal = isHydrated
    ? urlModal
    : (initialProps.initialModal ?? urlModal);
  const activeId = isHydrated
    ? urlId
    : (initialProps.initialModalId ?? urlId);

  const handleTabChange = (tab: TabType) => {
    setParams({ tab: tab === "all" ? null : tab, page: null });
  };

  const handleCategoryChange = (categoryId: string) => {
    setParams({ category: categoryId === "all" ? null : categoryId, page: null });
  };

  const handleAreaChange = (areaId: string) => {
    setParams({ area: areaId === "all" ? null : areaId, page: null });
  };

  const handleSubChange = (sub: SubscriptionStatusFilter) => {
    setParams({ sub: sub === "all" ? null : sub, page: null });
  };

  const handleClearSearch = () => {
    setDraftQuery(null);
    setParams({ q: null, page: null });
  };

  const handleClearFilters = () => {
    setDraftQuery(null);
    setParams({ category: null, area: null, sub: null, q: null, page: null });
  };

  const handlePageChange = (page: number) => {
    setParam("page", page > 1 ? String(page) : null);
  };

  return {
    activeTab,
    searchQuery,
    setSearchQuery: setDraftQuery,
    filterCategories,
    filterAreas,
    activeCategoryId,
    activeAreaId,
    activeSub,
    hasActiveFilters,
    counts,
    filteredTechnicians,
    paginatedTechnicians,
    currentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    activeModal,
    activeId,
    openModal,
    closeModal,
    handleTabChange,
    handleCategoryChange,
    handleAreaChange,
    handleSubChange,
    handleClearSearch,
    handleClearFilters,
    handlePageChange,
  };
}
