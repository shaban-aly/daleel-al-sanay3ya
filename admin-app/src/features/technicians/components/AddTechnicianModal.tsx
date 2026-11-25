"use client";

import * as React from "react";
import { UserPlus, AlertCircle, Sparkles } from "lucide-react";
import { Modal, Button, Input } from "@/components/ui";
import { uploadAdminAvatar, validateImageFile } from "@/lib/storage";
import { createTechnicianByAdminAction } from "../management-actions";
import { AvatarUploadField } from "./AvatarUploadField";
import { SubscriptionDaysPicker } from "./SubscriptionDaysPicker";
import { TechnicianContactFields } from "./TechnicianContactFields";
import { TechnicianTaxonomyFields } from "./TechnicianTaxonomyFields";
import type { Category, Area } from "@/features/taxonomy";

export interface AddTechnicianModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  areas: Area[];
  onSuccess: (newTechnician: { id: string; fullName: string }) => void;
}

export const AddTechnicianModal: React.FC<AddTechnicianModalProps> = ({
  isOpen,
  onClose,
  categories,
  areas,
  onSuccess,
}) => {
  const [fullName, setFullName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [areaId, setAreaId] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [isSameAsPhone, setIsSameAsPhone] = React.useState(true);
  const [bio, setBio] = React.useState("");
  const [subscriptionDays, setSubscriptionDays] = React.useState<number>(30);
  const [customDays, setCustomDays] = React.useState("");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const avatarPreviewRef = React.useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const revokePreview = React.useCallback(() => {
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
      avatarPreviewRef.current = null;
    }
  }, []);

  const resetAvatar = React.useCallback(() => {
    revokePreview();
    setAvatarFile(null);
    setAvatarPreview(null);
  }, [revokePreview]);

  // ضمان إعادة تهيئة النموذج فقط عند فتح النافذة المنبثقة وليس عند اختيار صورة
  const prevOpenRef = React.useRef(isOpen);
  React.useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setFullName("");
      setCategoryId(categories[0]?.id || "");
      setAreaId(areas[0]?.id || "");
      setPhone("");
      setWhatsapp("");
      setIsSameAsPhone(true);
      setBio("");
      setSubscriptionDays(30);
      setCustomDays("");
      revokePreview();
      setAvatarFile(null);
      setAvatarPreview(null);
      setError(null);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, categories, areas, revokePreview]);

  React.useEffect(() => {
    return () => {
      revokePreview();
    };
  }, [revokePreview]);

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (isSameAsPhone) setWhatsapp(val);
  };

  const handleSamePhoneToggle = (checked: boolean) => {
    setIsSameAsPhone(checked);
    if (checked) setWhatsapp(phone);
  };

  const handleAvatarSelect = (file: File) => {
    const validation = validateImageFile(file);
    if (!validation.ok) return setError(validation.error);
    setError(null);
    revokePreview();
    const nextUrl = URL.createObjectURL(file);
    avatarPreviewRef.current = nextUrl;
    setAvatarFile(file);
    setAvatarPreview(nextUrl);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetAvatar();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      return setError("يرجى إدخال اسم الصنايعي الكامل (حرفان على الأقل)");
    }
    if (!categoryId) return setError("يرجى اختيار مهنة الصنايعي");
    if (!areaId) return setError("يرجى اختيار المنطقة التابع لها");
    if (!phone.trim()) return setError("يرجى إدخال رقم هاتف الصنايعي");
    if (!whatsapp.trim()) return setError("يرجى إدخال رقم الواتساب");

    const finalDays = customDays ? parseInt(customDays, 10) : subscriptionDays;
    if (isNaN(finalDays) || finalDays < 0 || finalDays > 365) {
      return setError("يرجى تحديد مدة اشتراك صالحة (0 إلى 365 يوماً)");
    }

    setIsSubmitting(true);

    try {
      let uploadedAvatarPath: string | undefined = undefined;
      if (avatarFile) {
        const uploadRes = await uploadAdminAvatar(avatarFile);
        if (!uploadRes.ok) {
          setError(uploadRes.error);
          return;
        }
        uploadedAvatarPath = uploadRes.filePath;
      }

      const res = await createTechnicianByAdminAction({
        fullName: fullName.trim(),
        categoryId,
        areaId,
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        bio: bio.trim() || undefined,
        avatarUrl: uploadedAvatarPath,
        subscriptionDays: finalDays,
      });

      if (!res.success) {
        setError(res.error || "فشل إضافة الصنايعي، يرجى المحاولة ثانية");
        return;
      }

      resetAvatar();
      onSuccess({ id: res.data?.id || "", fullName: fullName.trim() });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء إضافة الصنايعي";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <UserPlus className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>إضافة صنايعي جديد (مُدار إدارياً)</span>
        </div>
      }
      description="إنشاء ملف صنايعي مفعل وموثق مباشرة بدون الحاجة لتسجيل حساب مسبق"
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 py-1 text-sm text-foreground">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl border bg-danger/10 border-danger/30 text-danger text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* 1) الاسم الكامل */}
        <Input
          label="الاسم الكامل للصنايعي *"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="مثال: أحمد عبد الرحمن"
          disabled={isSubmitting}
          required
        />

        {/* 2) المهنة والمنطقة */}
        <TechnicianTaxonomyFields
          categoryId={categoryId}
          areaId={areaId}
          categories={categories}
          areas={areas}
          onCategoryChange={setCategoryId}
          onAreaChange={setAreaId}
          disabled={isSubmitting}
        />

        {/* 3) الهاتف والواتساب */}
        <TechnicianContactFields
          phone={phone}
          whatsapp={whatsapp}
          isSameAsPhone={isSameAsPhone}
          onPhoneChange={handlePhoneChange}
          onWhatsappChange={(val) => {
            setWhatsapp(val);
            if (isSameAsPhone) setIsSameAsPhone(false);
          }}
          onToggleSameAsPhone={handleSamePhoneToggle}
          disabled={isSubmitting}
        />

        {/* 4) الصورة الشخصية */}
        <AvatarUploadField
          avatarPreview={avatarPreview}
          onSelectFile={handleAvatarSelect}
          onRemove={resetAvatar}
          onError={setError}
          disabled={isSubmitting}
        />

        {/* 5) نبذة مختصرة */}
        <div className="space-y-1.5 text-start">
          <label htmlFor="tech-bio" className="block text-sm font-semibold text-foreground select-none">
            نبذة مختصرة (اختياري)
          </label>
          <textarea
            id="tech-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="خبرات الصنايعي أو الخدمات التي يقدمها…"
            rows={2}
            disabled={isSubmitting}
            className="w-full text-xs p-3 rounded-xl bg-elevated border border-border-strong text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent placeholder:text-muted-foreground resize-none"
          />
        </div>

        {/* 6) مدة الاشتراك الأولية */}
        <SubscriptionDaysPicker
          subscriptionDays={subscriptionDays}
          customDays={customDays}
          onSelectDays={(d) => {
            setSubscriptionDays(d);
            setCustomDays("");
          }}
          onCustomDaysChange={(val) => {
            setCustomDays(val);
            const n = parseInt(val, 10);
            if (!isNaN(n)) setSubscriptionDays(n);
          }}
          disabled={isSubmitting}
        />

        {/* أزرار الإجراءات */}
        <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="جاري الإضافة والتفعيل…"
            className="w-full sm:w-auto"
            icon={<Sparkles className="size-4 shrink-0" aria-hidden="true" />}
          >
            إضافة وتفعيل الصنايعي
          </Button>
        </div>
      </form>
    </Modal>
  );
};
