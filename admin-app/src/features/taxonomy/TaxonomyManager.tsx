"use client";

import * as React from "react";
import {
  Plus,
  Edit2,
  Power,
  Search,
  Layers,
  MapPin,
  Wrench,
  Zap,
  Hammer,
  Paintbrush,
  Fan,
  Cpu,
  Car,
  Sparkles,
  Flame,
  ShieldCheck,
  Tv,
  Check,
  AlertCircle,
  LucideIcon,
} from "lucide-react";
import { Button, Input, Badge, Modal } from "@/components/ui";
import type { Category, Area } from "./queries";
import {
  createCategory,
  updateCategory,
  toggleCategoryActive,
  createArea,
  updateArea,
  toggleAreaActive,
} from "./actions";

export interface TaxonomyManagerProps {
  initialCategories: Category[];
  initialAreas: Area[];
}

// قائمة بأشهر أيقونات المهن الشائعة للاختيار السريع
const COMMON_TRADE_ICONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "wrench", label: "سباكة / صيانة", icon: Wrench },
  { id: "zap", label: "كهرباء", icon: Zap },
  { id: "hammer", label: "نجارة", icon: Hammer },
  { id: "paintbrush", label: "نقاشة ودهانات", icon: Paintbrush },
  { id: "fan", label: "تكييف وتبريد", icon: Fan },
  { id: "cpu", label: "أجهزة منزلية", icon: Cpu },
  { id: "car", label: "ميكانيكا وسيارات", icon: Car },
  { id: "sparkles", label: "نظافة وخدمات", icon: Sparkles },
  { id: "flame", label: "غاز وشعلات", icon: Flame },
  { id: "shield", label: "أمن وكاميرات", icon: ShieldCheck },
  { id: "tv", label: "دش ورسيفر", icon: Tv },
  { id: "layers", label: "ألوميتال وزجاج", icon: Layers },
];

function getCategoryIconComponent(iconName: string | null): LucideIcon {
  if (!iconName) return Wrench;
  const match = COMMON_TRADE_ICONS.find(
    (i) => i.id.toLowerCase() === iconName.toLowerCase()
  );
  return match ? match.icon : Wrench;
}

export const TaxonomyManager: React.FC<TaxonomyManagerProps> = ({
  initialCategories,
  initialAreas,
}) => {
  // التبويب النشط
  const [activeTab, setActiveTab] = React.useState<"categories" | "areas">(
    "categories"
  );

  // البحث والفلترة
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "inactive"
  >("all");

  // رسائل التنبيه للمستخدم
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // حالة التحميل أثناء العمليات
  const [isPending, startTransition] = React.useTransition();

  // النوافذ المنبثقة للمهن
  const [isAddCategoryOpen, setIsAddCategoryOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(
    null
  );

  // النوافذ المنبثقة للمناطق
  const [isAddAreaOpen, setIsAddAreaOpen] = React.useState(false);
  const [editingArea, setEditingArea] = React.useState<Area | null>(null);

  // حقول نموذج المهنة
  const [categoryForm, setCategoryForm] = React.useState({
    name: "",
    slug: "",
    icon: "wrench",
    sort_order: 0,
  });
  const [categoryErrors, setCategoryErrors] = React.useState<
    Record<string, string>
  >({});

  // حقول نموذج المنطقة
  const [areaForm, setAreaForm] = React.useState({
    name: "",
    slug: "",
    sort_order: 0,
  });
  const [areaErrors, setAreaErrors] = React.useState<Record<string, string>>({});

  // إخفاء التنبيه تلقائياً بعد 5 ثوانٍ
  React.useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // ============================================================
  // تصفية القوائم
  // ============================================================
  const filteredCategories = React.useMemo(() => {
    return initialCategories.filter((cat) => {
      const matchesSearch =
        cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.slug.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? cat.is_active
          : !cat.is_active;
      return matchesSearch && matchesStatus;
    });
  }, [initialCategories, searchQuery, statusFilter]);

  const filteredAreas = React.useMemo(() => {
    return initialAreas.filter((area) => {
      const matchesSearch =
        area.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        area.slug.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
          ? area.is_active
          : !area.is_active;
      return matchesSearch && matchesStatus;
    });
  }, [initialAreas, searchQuery, statusFilter]);

  // ============================================================
  // معالجات المهن
  // ============================================================
  const openAddCategory = () => {
    setCategoryForm({
      name: "",
      slug: "",
      icon: "wrench",
      sort_order: initialCategories.length * 10,
    });
    setCategoryErrors({});
    setIsAddCategoryOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon || "wrench",
      sort_order: cat.sort_order,
    });
    setCategoryErrors({});
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      setCategoryErrors({ name: "اسم المهنة مطلوب" });
      return;
    }

    startTransition(async () => {
      let res;
      if (editingCategory) {
        res = await updateCategory(editingCategory.id, {
          name: categoryForm.name,
          slug: categoryForm.slug,
          icon: categoryForm.icon,
          sort_order: categoryForm.sort_order,
        });
      } else {
        res = await createCategory({
          name: categoryForm.name,
          slug: categoryForm.slug,
          icon: categoryForm.icon,
          sort_order: categoryForm.sort_order,
        });
      }

      if (res.success) {
        setFeedback({
          type: "success",
          message: editingCategory
            ? "تم تحديث المهنة بنجاح."
            : "تمت إضافة المهنة الجديدة بنجاح.",
        });
        setIsAddCategoryOpen(false);
        setEditingCategory(null);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "حدث خطأ أثناء حفظ المهنة.",
        });
      }
    });
  };

  const handleToggleCategory = (cat: Category) => {
    startTransition(async () => {
      const res = await toggleCategoryActive(cat.id, cat.is_active);
      if (res.success) {
        setFeedback({
          type: "success",
          message: cat.is_active
            ? `تم تعطيل مهنة «${cat.name}».`
            : `تم تفعيل مهنة «${cat.name}».`,
        });
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل تغيير حالة المهنة.",
        });
      }
    });
  };

  // ============================================================
  // معالجات المناطق
  // ============================================================
  const openAddArea = () => {
    setAreaForm({
      name: "",
      slug: "",
      sort_order: initialAreas.length * 10,
    });
    setAreaErrors({});
    setIsAddAreaOpen(true);
  };

  const openEditArea = (area: Area) => {
    setEditingArea(area);
    setAreaForm({
      name: area.name,
      slug: area.slug,
      sort_order: area.sort_order,
    });
    setAreaErrors({});
  };

  const handleSaveArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaForm.name.trim()) {
      setAreaErrors({ name: "اسم المنطقة مطلوب" });
      return;
    }

    startTransition(async () => {
      let res;
      if (editingArea) {
        res = await updateArea(editingArea.id, {
          name: areaForm.name,
          slug: areaForm.slug,
          sort_order: areaForm.sort_order,
        });
      } else {
        res = await createArea({
          name: areaForm.name,
          slug: areaForm.slug,
          sort_order: areaForm.sort_order,
        });
      }

      if (res.success) {
        setFeedback({
          type: "success",
          message: editingArea
            ? "تم تحديث المنطقة بنجاح."
            : "تمت إضافة المنطقة الجديدة بنجاح.",
        });
        setIsAddAreaOpen(false);
        setEditingArea(null);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "حدث خطأ أثناء حفظ المنطقة.",
        });
      }
    });
  };

  const handleToggleArea = (area: Area) => {
    startTransition(async () => {
      const res = await toggleAreaActive(area.id, area.is_active);
      if (res.success) {
        setFeedback({
          type: "success",
          message: area.is_active
            ? `تم تعطيل منطقة «${area.name}».`
            : `تم تفعيل منطقة «${area.name}».`,
        });
      } else {
        setFeedback({
          type: "error",
          message: res.error || "فشل تغيير حالة المنطقة.",
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* تنبيه النتائج (Feedback Banner) */}
      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
            feedback.type === "success"
              ? "bg-action/10 border-action text-foreground"
              : "bg-danger/10 border-danger text-foreground"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="size-5 text-action shrink-0" />
          ) : (
            <AlertCircle className="size-5 text-danger shrink-0" />
          )}
          <span className="text-sm font-semibold">{feedback.message}</span>
        </div>
      )}

      {/* الشريط العلوي للتحكم: التبويبات وزر الإضافة الرئيسي */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* التبويبات */}
        <div className="inline-flex items-center p-1.5 rounded-xl bg-card border border-border">
          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={`flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              activeTab === "categories"
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-elevated"
            }`}
          >
            <Layers className="size-4 shrink-0" />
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
            onClick={() => setActiveTab("areas")}
            className={`flex items-center gap-2.5 px-4 py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              activeTab === "areas"
                ? "bg-accent text-on-accent shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-elevated"
            }`}
          >
            <MapPin className="size-4 shrink-0" />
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
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={openAddCategory}
            >
              إضافة مهنة جديدة
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={openAddArea}
            >
              إضافة منطقة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* شريط الفلاتر والبحث */}
      <div className="bg-card border border-border rounded-[var(--radius-card)] p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:flex-1">
          <Search className="size-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeTab === "categories"
                ? "ابحث باسم المهنة أو المعرّف (Slug)..."
                : "ابحث باسم المنطقة أو المعرّف (Slug)..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-11 pr-10 pl-3.5 rounded-xl bg-elevated border border-border-strong text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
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
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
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
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              statusFilter === "inactive"
                ? "bg-warning text-on-warning border-warning"
                : "bg-elevated text-muted-foreground border-border hover:bg-popover"
            }`}
          >
            المعطل فقط
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* جدول المهن */}
      {/* ============================================================ */}
      {activeTab === "categories" && (
        <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] overflow-hidden">
          {filteredCategories.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Layers className="size-12 mx-auto text-muted-foreground opacity-60" />
              <h3 className="text-base font-bold text-foreground">
                لا توجد مهن مطابقة
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {searchQuery || statusFilter !== "all"
                  ? "جرب تعديل خيارات البحث أو الفلترة لعرض نتائج أكثر."
                  : "لم يتم تسجيل أي مهن حتى الآن. يمكنك البدء بإضافة مهنة جديدة."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-border bg-elevated text-muted-foreground text-xs font-bold">
                    <th className="py-3.5 px-4">المهنة</th>
                    <th className="py-3.5 px-4">الرابط اللطيف (Slug)</th>
                    <th className="py-3.5 px-4 text-center">الترتيب</th>
                    <th className="py-3.5 px-4 text-center">الحالة</th>
                    <th className="py-3.5 px-4 text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCategories.map((cat) => {
                    const IconComp = getCategoryIconComponent(cat.icon);
                    const catColorIndex = (cat.sort_order % 12) + 1;

                    return (
                      <tr
                        key={cat.id}
                        className="hover:bg-elevated/40 transition-colors"
                      >
                        {/* الأيقونة والاسم */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="size-9 rounded-xl flex items-center justify-center shrink-0 text-on-accent shadow-xs"
                              style={{
                                backgroundColor: `var(--cat-${catColorIndex})`,
                              }}
                            >
                              <IconComp className="size-4" />
                            </div>
                            <div>
                              <p className="font-bold text-foreground">
                                {cat.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                رمز الأيقونة: {cat.icon || "تلقائي"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Slug */}
                        <td className="py-3.5 px-4">
                          <code className="text-xs font-mono bg-elevated border border-border px-2 py-1 rounded-md text-foreground">
                            {cat.slug}
                          </code>
                        </td>

                        {/* الترتيب */}
                        <td className="py-3.5 px-4 text-center font-semibold text-muted-foreground">
                          {cat.sort_order}
                        </td>

                        {/* الحالة */}
                        <td className="py-3.5 px-4 text-center">
                          {cat.is_active ? (
                            <Badge variant="approved">نشط</Badge>
                          ) : (
                            <Badge variant="expired">معطل</Badge>
                          )}
                        </td>

                        {/* الإجراءات */}
                        <td className="py-3.5 px-4 text-left">
                          <div className="inline-flex items-center gap-2">
                            {/* زر التبديل */}
                            <button
                              type="button"
                              onClick={() => handleToggleCategory(cat)}
                              disabled={isPending}
                              title={
                                cat.is_active ? "تعطيل المهنة" : "تفعيل المهنة"
                              }
                              className={`p-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                cat.is_active
                                  ? "bg-elevated text-danger border-border hover:bg-danger/10"
                                  : "bg-action/10 text-action border-action/30 hover:bg-action/20"
                              }`}
                            >
                              <Power className="size-4 shrink-0" />
                            </button>

                            {/* زر التعديل */}
                            <Button
                              variant="secondary"
                              onClick={() => openEditCategory(cat)}
                              disabled={isPending}
                              className="min-h-9 px-3 py-1 text-xs"
                              icon={<Edit2 className="size-3.5" />}
                            >
                              تعديل
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* جدول المناطق */}
      {/* ============================================================ */}
      {activeTab === "areas" && (
        <div className="bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)] overflow-hidden">
          {filteredAreas.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <MapPin className="size-12 mx-auto text-muted-foreground opacity-60" />
              <h3 className="text-base font-bold text-foreground">
                لا توجد مناطق مطابقة
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {searchQuery || statusFilter !== "all"
                  ? "جرب تعديل خيارات البحث أو الفلترة لعرض نتائج أكثر."
                  : "لم يتم تسجيل أي مناطق حتى الآن. يمكنك البدء بإضافة منطقة جديدة."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-border bg-elevated text-muted-foreground text-xs font-bold">
                    <th className="py-3.5 px-4">اسم المنطقة</th>
                    <th className="py-3.5 px-4">الرابط اللطيف (Slug)</th>
                    <th className="py-3.5 px-4 text-center">الترتيب</th>
                    <th className="py-3.5 px-4 text-center">الحالة</th>
                    <th className="py-3.5 px-4 text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAreas.map((area) => (
                    <tr
                      key={area.id}
                      className="hover:bg-elevated/40 transition-colors"
                    >
                      {/* اسم المنطقة */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-lg bg-elevated border border-border flex items-center justify-center shrink-0 text-accent">
                            <MapPin className="size-4" />
                          </div>
                          <span className="font-bold text-foreground">
                            {area.name}
                          </span>
                        </div>
                      </td>

                      {/* Slug */}
                      <td className="py-3.5 px-4">
                        <code className="text-xs font-mono bg-elevated border border-border px-2 py-1 rounded-md text-foreground">
                          {area.slug}
                        </code>
                      </td>

                      {/* الترتيب */}
                      <td className="py-3.5 px-4 text-center font-semibold text-muted-foreground">
                        {area.sort_order}
                      </td>

                      {/* الحالة */}
                      <td className="py-3.5 px-4 text-center">
                        {area.is_active ? (
                          <Badge variant="approved">نشط</Badge>
                        ) : (
                          <Badge variant="expired">معطل</Badge>
                        )}
                      </td>

                      {/* الإجراءات */}
                      <td className="py-3.5 px-4 text-left">
                        <div className="inline-flex items-center gap-2">
                          {/* زر التبديل */}
                          <button
                            type="button"
                            onClick={() => handleToggleArea(area)}
                            disabled={isPending}
                            title={
                              area.is_active
                                ? "تعطيل المنطقة"
                                : "تفعيل المنطقة"
                            }
                            className={`p-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              area.is_active
                                ? "bg-elevated text-danger border-border hover:bg-danger/10"
                                : "bg-action/10 text-action border-action/30 hover:bg-action/20"
                            }`}
                          >
                            <Power className="size-4 shrink-0" />
                          </button>

                          {/* زر التعديل */}
                          <Button
                            variant="secondary"
                            onClick={() => openEditArea(area)}
                            disabled={isPending}
                            className="min-h-9 px-3 py-1 text-xs"
                            icon={<Edit2 className="size-3.5" />}
                          >
                            تعديل
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* نافذة منبثقة: إضافة / تعديل مهنة */}
      {/* ============================================================ */}
      <Modal
        isOpen={isAddCategoryOpen || Boolean(editingCategory)}
        onClose={() => {
          setIsAddCategoryOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? "تعديل المهنة" : "إضافة مهنة جديدة"}
        description="المهن المتاحة ستظهر للصنايعية أثناء التسجيل وللعملاء في شريط الفلاتر"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4 pt-2">
          {/* حقل اسم المهنة */}
          <Input
            label="اسم المهنة"
            placeholder="مثال: سباكة وصحي، كهربائي منازل..."
            value={categoryForm.name}
            onChange={(e) => {
              setCategoryForm({ ...categoryForm, name: e.target.value });
              if (categoryErrors.name) {
                setCategoryErrors({ ...categoryErrors, name: "" });
              }
            }}
            error={categoryErrors.name}
            required
          />

          {/* حقل الرابط اللطيف Slug */}
          <Input
            label="الرابط اللطيف (Slug)"
            placeholder="يُترك فارغاً للتوليد التلقائي من الاسم"
            value={categoryForm.slug}
            onChange={(e) =>
              setCategoryForm({ ...categoryForm, slug: e.target.value })
            }
            helperText="يُستخدم في روابط التصفية والبحث (مثال: plumbing)"
          />

          {/* حقل اختيار الأيقونة */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-foreground">
              أيقونة المهنة
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1 max-h-40 overflow-y-auto p-1 border border-border rounded-xl bg-elevated">
              {COMMON_TRADE_ICONS.map((item) => {
                const Icon = item.icon;
                const isSelected = categoryForm.icon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setCategoryForm({ ...categoryForm, icon: item.id })
                    }
                    className={`flex items-center gap-2 p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer text-right ${
                      isSelected
                        ? "bg-accent text-on-accent border-accent"
                        : "bg-card text-foreground border-border hover:bg-popover"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              يمكنك أيضاً كتابة اسم مخصص لأيقونة من مكتبة Lucide أدناه
            </p>
            <Input
              placeholder="اسم الأيقونة (مثل: wrench, zap, hammer)"
              value={categoryForm.icon}
              onChange={(e) =>
                setCategoryForm({ ...categoryForm, icon: e.target.value })
              }
            />
          </div>

          {/* حقل الترتيب */}
          <Input
            type="number"
            label="ترتيب العرض (sort_order)"
            placeholder="0"
            value={categoryForm.sort_order}
            onChange={(e) =>
              setCategoryForm({
                ...categoryForm,
                sort_order: Number(e.target.value),
              })
            }
            helperText="الرقم الأقل يظهر أولاً في الفلاتر والقوائم"
          />

          {/* أزرار الحفظ والإلغاء */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button
              variant="secondary"
              onClick={() => {
                setIsAddCategoryOpen(false);
                setEditingCategory(null);
              }}
              disabled={isPending}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isPending}
              loadingText="جاري الحفظ..."
            >
              {editingCategory ? "حفظ التعديلات" : "إضافة المهنة"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================ */}
      {/* نافذة منبثقة: إضافة / تعديل منطقة */}
      {/* ============================================================ */}
      <Modal
        isOpen={isAddAreaOpen || Boolean(editingArea)}
        onClose={() => {
          setIsAddAreaOpen(false);
          setEditingArea(null);
        }}
        title={editingArea ? "تعديل المنطقة" : "إضافة منطقة جديدة"}
        description="المناطق الجغرافية التي يخدمها الصنايعية في المنصة"
      >
        <form onSubmit={handleSaveArea} className="space-y-4 pt-2">
          {/* حقل اسم المنطقة */}
          <Input
            label="اسم المنطقة"
            placeholder="مثال: مدينة نصر، المعادي، الشيخ زايد..."
            value={areaForm.name}
            onChange={(e) => {
              setAreaForm({ ...areaForm, name: e.target.value });
              if (areaErrors.name) {
                setAreaErrors({ ...areaErrors, name: "" });
              }
            }}
            error={areaErrors.name}
            required
          />

          {/* حقل الرابط اللطيف Slug */}
          <Input
            label="الرابط اللطيف (Slug)"
            placeholder="يُترك فارغاً للتوليد التلقائي من الاسم"
            value={areaForm.slug}
            onChange={(e) =>
              setAreaForm({ ...areaForm, slug: e.target.value })
            }
            helperText="يُستخدم في روابط التصفية والبحث (مثال: nasr-city)"
          />

          {/* حقل الترتيب */}
          <Input
            type="number"
            label="ترتيب العرض (sort_order)"
            placeholder="0"
            value={areaForm.sort_order}
            onChange={(e) =>
              setAreaForm({
                ...areaForm,
                sort_order: Number(e.target.value),
              })
            }
            helperText="الرقم الأقل يظهر أولاً في الفلاتر والقوائم"
          />

          {/* أزرار الحفظ والإلغاء */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button
              variant="secondary"
              onClick={() => {
                setIsAddAreaOpen(false);
                setEditingArea(null);
              }}
              disabled={isPending}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isPending}
              loadingText="جاري الحفظ..."
            >
              {editingArea ? "حفظ التعديلات" : "إضافة المنطقة"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
