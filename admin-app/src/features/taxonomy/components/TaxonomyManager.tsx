"use client";

import * as React from "react";
import { Plus, Layers, MapPin } from "lucide-react";
import { Button, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
import {
  Category,
  Area,
  TaxonomyFeedback,
  TaxonomyManagerProps,
} from "../types";
import {
  CategoriesList,
  AreasList,
  CategoryFormModal,
  AreaFormModal,
  TaxonomyFeedbackBanner,
  TaxonomyFilters,
} from "./";

export const TaxonomyManager: React.FC<TaxonomyManagerProps> = ({
  initialCategories,
  initialAreas,
}) => {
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
  const activeTab: "categories" | "areas" =
    rawTab === "areas" ? "areas" : "categories";

  const rawStatus = getParam("status");
  const statusFilter: "all" | "active" | "inactive" =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

  const urlQ = getParam("q");
  const [searchQuery, setSearchQuery] = React.useState(urlQ);
  const [feedback, setFeedback] = React.useState<TaxonomyFeedback | null>(null);

  const [prevUrlQ, setPrevUrlQ] = React.useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchQuery(urlQ);
  }

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlQ) setParam("q", searchQuery.trim() || null);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParam]);

  const editingCategory = React.useMemo<Category | null>(
    () =>
      activeTab === "categories" && activeModal === "edit" && activeId
        ? initialCategories.find((c) => c.id === activeId) || null
        : null,
    [activeTab, activeModal, activeId, initialCategories]
  );
  const isAddCategoryOpen = activeTab === "categories" && activeModal === "add";

  const editingArea = React.useMemo<Area | null>(
    () =>
      activeTab === "areas" && activeModal === "edit" && activeId
        ? initialAreas.find((a) => a.id === activeId) || null
        : null,
    [activeTab, activeModal, activeId, initialAreas]
  );
  const isAddAreaOpen = activeTab === "areas" && activeModal === "add";

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const filterItem = React.useCallback(
    (item: { name: string; slug: string; is_active: boolean }) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q || item.name.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? item.is_active : !item.is_active);
      return matchesSearch && matchesStatus;
    },
    [searchQuery, statusFilter]
  );

  const filteredCategories = React.useMemo(
    () => initialCategories.filter(filterItem),
    [initialCategories, filterItem]
  );

  const filteredAreas = React.useMemo(
    () => initialAreas.filter(filterItem),
    [initialAreas, filterItem]
  );

  const isSearchingOrFiltered = searchQuery.trim() !== "" || statusFilter !== "all";

  const handleTabChange = (val: "categories" | "areas") => {
    setParams({ tab: val === "categories" ? null : val, modal: null, id: null });
  };

  const handleStatusFilterChange = (status: "all" | "active" | "inactive") => {
    setParam("status", status === "all" ? null : status);
  };

  const handleModalFeedback = (fb: TaxonomyFeedback) => {
    if (fb.type === "success") {
      closeModal();
    }
    setFeedback(fb);
  };

  const getBadgeClass = (isActive: boolean) =>
    `inline-flex items-center justify-center px-2 py-0.5 text-xs rounded-full tabular-nums ${
      isActive
        ? "bg-on-accent/20 text-on-accent"
        : "bg-elevated text-muted-foreground border border-border"
    }`;

  return (
    <div className="space-y-6">
      <TaxonomyFeedbackBanner feedback={feedback} />

      {/* الشريط العلوي للتحكم: التبويبات وزر الإضافة الرئيسي والمحتوى */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => handleTabChange(val as "categories" | "areas")}
        className="w-full space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <TabsList aria-label="أقسام التصنيف">
            <TabsTrigger value="categories" className="flex items-center gap-2.5">
              <Layers className="size-4 shrink-0" aria-hidden="true" />
              <span>المهن</span>
              <span dir="ltr" className={getBadgeClass(activeTab === "categories")}>
                {initialCategories.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="areas" className="flex items-center gap-2.5">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span>المناطق</span>
              <span dir="ltr" className={getBadgeClass(activeTab === "areas")}>
                {initialAreas.length}
              </span>
            </TabsTrigger>
          </TabsList>

          <div>
            <Button
              type="button"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => openModal("add")}
            >
              {activeTab === "categories" ? "إضافة مهنة جديدة" : "إضافة منطقة جديدة"}
            </Button>
          </div>
        </div>

        {/* شريط الفلاتر والبحث */}
        <TaxonomyFilters
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
        />

        {/* المحتوى حسب التبويب النشط */}
        <TabsContent value="categories">
          <CategoriesList
            categories={filteredCategories}
            isSearchingOrFiltered={isSearchingOrFiltered}
            onEdit={(cat) => openModal("edit", cat.id)}
            onFeedback={setFeedback}
          />
        </TabsContent>

        <TabsContent value="areas">
          <AreasList
            areas={filteredAreas}
            isSearchingOrFiltered={isSearchingOrFiltered}
            onEdit={(area) => openModal("edit", area.id)}
            onFeedback={setFeedback}
          />
        </TabsContent>
      </Tabs>

      <CategoryFormModal
        isOpen={isAddCategoryOpen || Boolean(editingCategory)}
        onClose={closeModal}
        category={editingCategory}
        defaultSortOrder={initialCategories.length * 10}
        onFeedback={handleModalFeedback}
      />

      <AreaFormModal
        isOpen={isAddAreaOpen || Boolean(editingArea)}
        onClose={closeModal}
        area={editingArea}
        defaultSortOrder={initialAreas.length * 10}
        onFeedback={handleModalFeedback}
      />
    </div>
  );
};
