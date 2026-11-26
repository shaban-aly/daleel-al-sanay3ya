"use client";

import * as React from "react";
import { useUrlState } from "@/lib/hooks";
import { normalizeDigits } from "@/lib/utils";
import type { Area, Category } from "@/features/taxonomy";
import type { TechnicianListItem } from "../types";
import type { TabType } from "./TechnicianStatsTabs";
import { isTechnicianExpiringSoon } from "../utils";

const PAGE_SIZE = 15;
const VALID_TABS: readonly string[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "expiring",
];

export function useTechnicianFilters(
  technicians: TechnicianListItem[],
  categories: Category[],
  areas: Area[]
) {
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
  const urlCategory = getParam("category");
  const urlArea = getParam("area");
  const [searchQuery, setSearchQuery] = React.useState(urlQ);

  // مزامنة حالة البحث مع الرابط عند التنقل للخلف أو مسح الفلاتر
  const [prevUrlQ, setPrevUrlQ] = React.useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchQuery(urlQ);
  }

  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    const timer = setTimeout(() => {
      if (trimmed !== urlQ) {
        setParams({ q: trimmed || null, page: null });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParams]);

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
    searchQuery.trim() !== "";

  // تصفية أولية بحسب المهنة والمنطقة ونص البحث لتحديث عدادات التبويبات ديناميكياً
  const scopedTechnicians = React.useMemo(() => {
    const q = normalizeDigits(searchQuery).toLowerCase().trim();
    return technicians.filter((tech) => {
      if (activeCategoryId !== "all" && tech.category_id !== activeCategoryId) {
        return false;
      }
      if (activeAreaId !== "all" && tech.area_id !== activeAreaId) {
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
  }, [technicians, activeCategoryId, activeAreaId, searchQuery]);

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
      expiring: scopedTechnicians.filter(isTechnicianExpiringSoon).length,
    }),
    [scopedTechnicians]
  );

  const filteredTechnicians = React.useMemo(() => {
    if (activeTab === "all") return scopedTechnicians;
    if (activeTab === "expiring") {
      return scopedTechnicians.filter(isTechnicianExpiringSoon);
    }
    return scopedTechnicians.filter(
      (tech) => tech.verification_status === activeTab
    );
  }, [scopedTechnicians, activeTab]);

  const urlPage = Number(getParam("page")) || 1;
  const totalPages = Math.ceil(filteredTechnicians.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(urlPage, totalPages || 1));
  const paginatedTechnicians = React.useMemo(() => {
    return filteredTechnicians.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
    );
  }, [filteredTechnicians, currentPage]);

  const handleTabChange = (tab: TabType) => {
    setParams({ tab: tab === "all" ? null : tab, page: null });
  };

  const handleCategoryChange = (categoryId: string) => {
    setParams({ category: categoryId === "all" ? null : categoryId, page: null });
  };

  const handleAreaChange = (areaId: string) => {
    setParams({ area: areaId === "all" ? null : areaId, page: null });
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setParams({ q: null, page: null });
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setParams({ category: null, area: null, q: null, page: null });
  };

  const handlePageChange = (page: number) => {
    setParam("page", page > 1 ? String(page) : null);
  };

  return {
    activeTab,
    searchQuery,
    setSearchQuery,
    filterCategories,
    filterAreas,
    activeCategoryId,
    activeAreaId,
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
    handleClearSearch,
    handleClearFilters,
    handlePageChange,
  };
}
