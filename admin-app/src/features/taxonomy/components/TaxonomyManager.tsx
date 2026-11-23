"use client";

import * as React from "react";
import { Plus, Search, Layers, MapPin, Check, AlertCircle } from "lucide-react";
import { Button, Input, Tabs, TabsList, TabsTrigger } from "@/components/ui";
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

  // مزامنة حالة البحث مع الرابط (URL State)
  React.useEffect(() => {
    setSearchQuery(urlQ);
  }, [urlQ]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlQ) {
        setParam("q", searchQuery.trim() || null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlQ, setParam]);

  // استنتاج العنصر الجاري تعديله بناءً على المعرف في الرابط
  const editingCategory = React.useMemo<Category | null>(() => {
    if (activeTab === "categories" && activeModal === "edit" && activeId) {
      return initialCategories.find((c) => c.id === activeId) || null;
    }
    return null;
  }, [activeTab, activeModal, activeId, initialCategories]);

  const isAddCategoryOpen =
    activeTab === "categories" && activeModal === "add";

  const editingArea = React.useMemo<Area | null>(() => {
    if (activeTab === "areas" && activeModal === "edit" && activeId) {
      return initialAreas.find((a) => a.id === activeId) || null;
    }
    return null;
  }, [activeTab, activeModal, activeId, initialAreas]);

  const isAddAreaOpen = activeTab === "areas" && activeModal === "add";

  // إخفاء التنبيه تلقائياً بعد 5 ثوانٍ
  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // دالة مشتركة لتصفية المهن والمناطق بالبحث والحالة
  const filterItem = React.useCallback(
    (item: { name: string; slug: string; is_active: boolean }) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? item.is_active
          : !item.is_active;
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

  const isSearchingOrFiltered =
    searchQuery.trim() !== "" || statusFilter !== "all";

  const handleTabChange = (val: "categories" | "areas") => {
    setParams({
      tab: val === "categories" ? null : val,
      modal: null,
      id: null,
    });
  };

  const handleStatusFilterChange = (status: "all" | "active" | "inactive") => {
    setParam("status", status === "all" ? null : status);
  };

  return (
    <div className="space-y-6">
      {/* تنبيه النتائج (Feedback Banner) */}
      {feedback && (
        <div
          role="alert"
          aria-live="polite"
          className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
            feedback.type === "success"
              ? "bg-action/10 border-action text-foreground"
              : "bg-danger/10 border-danger text-foreground"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="size-5 text-action shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-5 text-danger shrink-0" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold">{feedback.message}</span>
        </div>
      )}

      {/* الشريط العلوي للتحكم: التبويبات وزر الإضافة الرئيسي */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* التبويبات */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => handleTabChange(val as "categories" | "areas")}
        >
          <TabsList aria-label="أقسام التصنيف">
            <TabsTrigger value="categories" className="flex items-center gap-2.5">
              <Layers className="size-4 shrink-0" aria-hidden="true" />
              <span>المهن</span>
              <span
                className={`inline-flex items-center justify-center px-2 py-0.5 text-xs rounded-full ${
                  activeTab === "categories"
                    ? "bg-on-accent/20 text-on-accent"
                    : "bg-elevated text-muted-foreground border border-border"
                }`}
              >
                {initialCategories.length}
              </span>
            </TabsTrigger>

            <TabsTrigger value="areas" className="flex items-center gap-2.5">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span>المناطق</span>
              <span
                className={`inline-flex items-center justify-center px-2 py-0.5 text-xs rounded-full ${
                  activeTab === "areas"
                    ? "bg-on-accent/20 text-on-accent"
                    : "bg-elevated text-muted-foreground border border-border"
                }`}
              >
                {initialAreas.length}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* زر الإضافة */}
        <div>
          {activeTab === "categories" ? (
            <Button
              type="button"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => openModal("add")}
            >
              إضافة مهنة جديدة
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => openModal("add")}
            >
              إضافة منطقة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* شريط الفلاتر والبحث */}
      <div className="bg-card border border-border rounded-[var(--radius-card)] p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center gap-3">
        <div className="w-full sm:flex-1">
          <Input
            icon={<Search className="size-4" />}
            type="text"
            aria-label="البحث في التصنيفات"
            placeholder={
              activeTab === "categories"
                ? "ابحث باسم المهنة أو المعرّف (Slug)…"
                : "ابحث باسم المنطقة أو المعرّف (Slug)…"
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-sm min-h-11"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleStatusFilterChange("all")}
            className={`min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              statusFilter === "all"
                ? "bg-accent text-on-accent border-accent"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            الكل
          </button>
          <button
            type="button"
            onClick={() => handleStatusFilterChange("active")}
            className={`min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              statusFilter === "active"
                ? "bg-action text-on-action border-action"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            النشط فقط
          </button>
          <button
            type="button"
            onClick={() => handleStatusFilterChange("inactive")}
            className={`min-h-11 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              statusFilter === "inactive"
                ? "bg-warning text-on-warning border-warning"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            المعطل فقط
          </button>
        </div>
      </div>

      {/* المحتوى حسب التبويب النشط */}
      {activeTab === "categories" ? (
        <div id="panel-categories" role="tabpanel" aria-labelledby="tab-categories">
          <CategoriesList
            categories={filteredCategories}
            isSearchingOrFiltered={isSearchingOrFiltered}
            onEdit={(cat) => openModal("edit", cat.id)}
            onFeedback={setFeedback}
          />
        </div>
      ) : (
        <div id="panel-areas" role="tabpanel" aria-labelledby="tab-areas">
          <AreasList
            areas={filteredAreas}
            isSearchingOrFiltered={isSearchingOrFiltered}
            onEdit={(area) => openModal("edit", area.id)}
            onFeedback={setFeedback}
          />
        </div>
      )}

      {/* نافذة المهن */}
      <CategoryFormModal
        isOpen={isAddCategoryOpen || Boolean(editingCategory)}
        onClose={closeModal}
        category={editingCategory}
        defaultSortOrder={initialCategories.length * 10}
        onFeedback={(fb) => {
          closeModal();
          setFeedback(fb);
        }}
      />

      {/* نافذة المناطق */}
      <AreaFormModal
        isOpen={isAddAreaOpen || Boolean(editingArea)}
        onClose={closeModal}
        area={editingArea}
        defaultSortOrder={initialAreas.length * 10}
        onFeedback={(fb) => {
          closeModal();
          setFeedback(fb);
        }}
      />
    </div>
  );
};
