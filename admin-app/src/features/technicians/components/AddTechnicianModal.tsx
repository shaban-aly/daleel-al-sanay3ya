"use client";

import * as React from "react";
import { UserPlus, AlertCircle, Sparkles } from "lucide-react";
import { Modal, Button, Input, Textarea } from "@/components/ui";
import { validateImageFile } from "@/lib/storage";
import { uploadAdminAvatar } from "../avatar-upload";
import { cleanupOrphanedAdminAvatarAction, createTechnicianByAdminAction } from "../management-actions";
import { validateTechnicianFormFields } from "../utils";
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
  const formId = React.useId();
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
  const uploadedAvatarRef = React.useRef<{ file: File; uploadedPath: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const revokePreview = React.useCallback(() => {
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
      avatarPreviewRef.current = null;
    }
  }, []);

  const cleanupPendingUpload = React.useCallback(() => {
    const pending = uploadedAvatarRef.current;
    if (pending) {
      uploadedAvatarRef.current = null;
      void cleanupOrphanedAdminAvatarAction(pending.uploadedPath);
    }
  }, []);

  const clearLocalAvatar = React.useCallback(() => {
    revokePreview();
    setAvatarFile(null);
    setAvatarPreview(null);
    uploadedAvatarRef.current = null;
  }, [revokePreview]);

  const resetAvatar = React.useCallback(() => {
    cleanupPendingUpload();
    clearLocalAvatar();
  }, [cleanupPendingUpload, clearLocalAvatar]);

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
      clearLocalAvatar();
      setError(null);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, categories, areas, clearLocalAvatar]);

  React.useEffect(() => () => revokePreview(), [revokePreview]);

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
    if (uploadedAvatarRef.current && uploadedAvatarRef.current.file !== file) {
      cleanupPendingUpload();
    }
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

    const fieldError = validateTechnicianFormFields({ fullName, categoryId, areaId, phone, whatsapp, bio });
    if (fieldError) return setError(fieldError);

    const trimmedCustomDays = customDays.trim();
    const finalDays = trimmedCustomDays ? Number(trimmedCustomDays) : subscriptionDays;
    if (!Number.isInteger(finalDays) || finalDays < 0 || finalDays > 365) {
      return setError("يرجى تحديد مدة اشتراك صالحة (عدد صحيح من 0 إلى 365 يوماً)");
    }

    setIsSubmitting(true);

    try {
      let uploadedAvatarPath: string | undefined = undefined;
      if (avatarFile) {
        if (uploadedAvatarRef.current?.file === avatarFile) {
          uploadedAvatarPath = uploadedAvatarRef.current.uploadedPath;
        } else {
          const uploadRes = await uploadAdminAvatar(avatarFile);
          if (!uploadRes.ok) {
            setError(uploadRes.error);
            return;
          }
          uploadedAvatarRef.current = { file: avatarFile, uploadedPath: uploadRes.filePath };
          uploadedAvatarPath = uploadRes.filePath;
        }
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
        uploadedAvatarRef.current = null;
        setError(res.error || "فشل إضافة الصنايعي، يرجى المحاولة ثانية");
        return;
      }

      clearLocalAvatar();
      onSuccess({ id: res.data?.id || "", fullName: fullName.trim() });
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
      closeOnBackdropClick={false}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <UserPlus className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>إضافة صنايعي جديد (مُدار إدارياً)</span>
        </div>
      }
      description="إنشاء ملف صنايعي مفعل وموثق مباشرة بدون الحاجة لتسجيل حساب مسبق"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 w-full">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting} className="w-full sm:w-auto">
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isSubmitting}
            loadingText="جاري الإضافة والتفعيل…"
            className="w-full sm:w-auto"
            icon={<Sparkles className="size-4 shrink-0" aria-hidden="true" />}
          >
            إضافة وتفعيل الصنايعي
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} autoComplete="off" className="space-y-4 py-1 text-sm text-foreground">
        {error && (
          <div role="alert" className="p-3 rounded-xl border bg-danger/10 border-danger/30 text-foreground text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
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
        <Textarea
          id="tech-bio"
          label="نبذة مختصرة (اختياري)"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="خبرات الصنايعي أو الخدمات التي يقدمها…"
          rows={2}
          disabled={isSubmitting}
          className="min-h-20 text-base md:text-sm resize-none"
        />

        {/* 6) مدة الاشتراك الأولية */}
        <SubscriptionDaysPicker
          subscriptionDays={subscriptionDays}
          customDays={customDays}
          onSelectDays={(d) => { setSubscriptionDays(d); setCustomDays(""); }}
          onCustomDaysChange={(val) => {
            setCustomDays(val);
            const n = Number(val.trim());
            if (val.trim() && Number.isInteger(n)) setSubscriptionDays(n);
          }}
          disabled={isSubmitting}
        />
      </form>
    </Modal>
  );
};
