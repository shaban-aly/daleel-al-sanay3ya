"use client";

import * as React from "react";
import { Plus, Search, Layers, MapPin, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";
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
  const [activeTab, setActiveTab] = React.useState<"categories" | "areas">(
    "categories"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "inactive"
  >("all");

  const [feedback, setFeedback] = React.useState<TaxonomyFeedback | null>(null);

  const [isAddCategoryOpen, setIsAddCategoryOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(
    null
  );

  const [isAddAreaOpen, setIsAddAreaOpen] = React.useState(false);
  const [editingArea, setEditingArea] = React.useState<Area | null>(null);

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
        <div
          role="tablist"
          aria-label="أقسام التصنيف"
          className="inline-flex items-center p-1.5 rounded-xl bg-card border border-border"
        >
          <button
            type="button"
            role="tab"
            id="tab-categories"
            aria-controls="panel-categories"
            aria-selected={activeTab === "categories"}
            onClick={() => setActiveTab("categories")}
            className={`flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              activeTab === "categories"
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-elevated"
            }`}
          >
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
          </button>

          <button
            type="button"
            role="tab"
            id="tab-areas"
            aria-controls="panel-areas"
            aria-selected={activeTab === "areas"}
            onClick={() => setActiveTab("areas")}
            className={`flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              activeTab === "areas"
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-elevated"
            }`}
          >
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
          </button>
        </div>

        {/* زر الإضافة */}
        <div>
          {activeTab === "categories" ? (
            <Button
              type="button"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => {
                setEditingCategory(null);
                setIsAddCategoryOpen(true);
              }}
            >
              إضافة مهنة جديدة
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => {
                setEditingArea(null);
                setIsAddAreaOpen(true);
              }}
            >
              إضافة منطقة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* شريط الفلاتر والبحث */}
      <div className="bg-card border border-border rounded-[var(--radius-card)] p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:flex-1">
          <Search className="size-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            aria-label="البحث في التصنيفات"
            placeholder={
              activeTab === "categories"
                ? "ابحث باسم المهنة أو المعرّف (Slug)…"
                : "ابحث باسم المنطقة أو المعرّف (Slug)…"
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-11 ps-10 pe-3.5 rounded-xl bg-elevated border border-border-strong text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              statusFilter === "all"
                ? "bg-accent text-on-accent border-accent"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            الكل
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("active")}
            className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              statusFilter === "active"
                ? "bg-action text-on-action border-action"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            النشط فقط
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("inactive")}
            className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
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
            onEdit={(cat) => setEditingCategory(cat)}
            onFeedback={setFeedback}
          />
        </div>
      ) : (
        <div id="panel-areas" role="tabpanel" aria-labelledby="tab-areas">
          <AreasList
            areas={filteredAreas}
            isSearchingOrFiltered={isSearchingOrFiltered}
            onEdit={(area) => setEditingArea(area)}
            onFeedback={setFeedback}
          />
        </div>
      )}

      {/* نافذة المهن */}
      <CategoryFormModal
        isOpen={isAddCategoryOpen || Boolean(editingCategory)}
        onClose={() => {
          setIsAddCategoryOpen(false);
          setEditingCategory(null);
        }}
        category={editingCategory}
        defaultSortOrder={initialCategories.length * 10}
        onFeedback={setFeedback}
      />

      {/* نافذة المناطق */}
      <AreaFormModal
        isOpen={isAddAreaOpen || Boolean(editingArea)}
        onClose={() => {
          setIsAddAreaOpen(false);
          setEditingArea(null);
        }}
        area={editingArea}
        defaultSortOrder={initialAreas.length * 10}
        onFeedback={setFeedback}
      />
    </div>
  );
};
