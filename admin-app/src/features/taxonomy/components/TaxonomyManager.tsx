"use client";

import * as React from "react";
import { Plus, Layers, MapPin } from "lucide-react";
import { Button, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { useUrlState } from "@/lib/hooks";
import { normalizeDigits } from "@/lib/utils";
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

const emptySubscribe = () => () => {};

export const TaxonomyManager: React.FC<TaxonomyManagerProps> = ({
  initialCategories,
  initialAreas,
  initialTab = "categories",
  initialStatus = "all",
  initialQuery = "",
  initialModal = null,
  initialModalId = null,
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

  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawTab = isHydrated ? getParam("tab") : initialTab;
  const activeTab: "categories" | "areas" =
    rawTab === "areas" ? "areas" : "categories";

  const rawStatus = isHydrated ? getParam("status") : initialStatus;
  const statusFilter: "all" | "active" | "inactive" =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

  const urlQ = isHydrated ? getParam("q") : initialQuery;
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const searchQuery = draftQuery ?? urlQ;
  const [feedback, setFeedback] = React.useState<TaxonomyFeedback | null>(null);

  const rawModal = isHydrated ? activeModal : initialModal;
  const rawModalId = isHydrated ? activeId : initialModalId;

  React.useEffect(() => {
    if (draftQuery === null) return;
    const timer = setTimeout(() => {
      const trimmed = draftQuery.trim() || null;
      if (trimmed !== (urlQ || null)) {
        setParam("q", trimmed);
      }
      setDraftQuery(null);
    }, 300);
    return () => clearTimeout(timer);
  }, [draftQuery, urlQ, setParam]);

  const editingCategory = React.useMemo<Category | null>(
    () =>
      activeTab === "categories" && rawModal === "edit" && rawModalId
        ? initialCategories.find((c) => c.id === rawModalId) || null
        : null,
    [activeTab, rawModal, rawModalId, initialCategories]
  );
  const isAddCategoryOpen = activeTab === "categories" && rawModal === "add";

  const editingArea = React.useMemo<Area | null>(
    () =>
      activeTab === "areas" && rawModal === "edit" && rawModalId
        ? initialAreas.find((a) => a.id === rawModalId) || null
        : null,
    [activeTab, rawModal, rawModalId, initialAreas]
  );
  const isAddAreaOpen = activeTab === "areas" && rawModal === "add";

  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const filterItem = React.useCallback(
    (item: { name: string; slug: string; is_active: boolean }) => {
      const q = normalizeDigits(searchQuery).toLowerCase().trim();
      const matchesSearch =
        !q ||
        normalizeDigits(item.name).toLowerCase().includes(q) ||
        normalizeDigits(item.slug).toLowerCase().includes(q);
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

        <TaxonomyFilters
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setDraftQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
        />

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
