"use client";

import * as React from "react";
import { Pencil, AlertCircle, AlertTriangle, Info, Save } from "lucide-react";
import { Modal, Button, Input, Textarea } from "@/components/ui";
import { AvatarUploadField } from "./AvatarUploadField";
import { TechnicianContactFields } from "./TechnicianContactFields";
import { TechnicianTaxonomyFields } from "./TechnicianTaxonomyFields";
import { useEditTechnicianForm } from "./useEditTechnicianForm";
import type { Category, Area } from "@/features/taxonomy";
import type { TechnicianListItem } from "../types";

export interface EditTechnicianPayload {
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatarUrl: string | null;
}

export interface EditTechnicianModalProps {
  isOpen: boolean;
  onClose: () => void;
  technician: TechnicianListItem | null;
  categories: Category[];
  areas: Area[];
  onSave: (
    tech: TechnicianListItem,
    payload: EditTechnicianPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  isProcessing: boolean;
}

export const EditTechnicianModal: React.FC<EditTechnicianModalProps> = ({
  isOpen,
  onClose,
  technician,
  categories,
  areas,
  onSave,
  isProcessing,
}) => {
  const formId = React.useId();
  const form = useEditTechnicianForm(isOpen, technician);

  if (!technician) return null;

  const busy = form.isUploading || isProcessing;
  const isAdminManaged = technician.user_id === null;

  const handleClose = () => {
    if (busy) return;
    form.revokePreview();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = await form.buildValidatedPayload();
      if (!payload) return;

      const res = await onSave(technician, payload);
      if (!res.ok) {
        form.setError(
          res.error || "فشل تحديث بيانات الصنايعي، يرجى المحاولة ثانية"
        );
      }
    } catch (err: unknown) {
      form.setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ غير متوقع أثناء تعديل بيانات الصنايعي"
      );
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
          <Pencil className="size-5 text-accent shrink-0" aria-hidden="true" />
          <span>تعديل بيانات الصنايعي</span>
        </div>
      }
      description={`تحديث بيانات الملف الشخصي للصنايعي ${technician.full_name}`}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={busy}
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={busy}
            loadingText="جاري حفظ التعديلات…"
            className="w-full sm:w-auto"
            icon={<Save className="size-4 shrink-0" aria-hidden="true" />}
          >
            حفظ التعديلات
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        autoComplete="off"
        className="space-y-4 py-1 text-sm text-foreground"
      >
        {form.error && (
          <div
            role="alert"
            className="p-3 rounded-xl border bg-danger/10 border-danger/30 text-foreground text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="size-4 text-danger shrink-0" aria-hidden="true" />
            <span>{form.error}</span>
          </div>
        )}

        <div className="p-3 rounded-xl border bg-elevated border-border-strong text-xs text-muted-foreground flex items-start gap-2">
          <Info className="size-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">
            {isAdminManaged
              ? "سجل مُضاف إدارياً — الإدارة هي المسؤولة عن كافة بياناته"
              : "حساب مسجّل ذاتياً — الاسم والمهنة مقفولان على الصنايعي، وباقي البيانات متاحة له من تطبيقه"}
          </span>
        </div>

        {technician.verification_status === "approved" && (
          <div className="p-3 rounded-xl border bg-warning/10 border-warning/30 text-xs text-foreground flex items-start gap-2">
            <AlertTriangle
              className="size-4 text-warning shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="leading-relaxed">
              تنبيه إداري: تعديل الاسم أو المهنة لحساب معتمد يؤثر على تطابق
              الهوية مع البطاقة والتقييمات السابقة.
            </span>
          </div>
        )}

        <Input
          label="الاسم الكامل للصنايعي *"
          value={form.fullName}
          onChange={(e) => form.setFullName(e.target.value)}
          placeholder="مثال: أحمد عبد الرحمن"
          disabled={busy}
          required
        />

        <TechnicianTaxonomyFields
          categoryId={form.categoryId}
          areaId={form.areaId}
          categories={categories}
          areas={areas}
          onCategoryChange={form.setCategoryId}
          onAreaChange={form.setAreaId}
          disabled={busy}
        />

        <TechnicianContactFields
          phone={form.phone}
          whatsapp={form.whatsapp}
          isSameAsPhone={form.isSameAsPhone}
          onPhoneChange={form.handlePhoneChange}
          onWhatsappChange={form.handleWhatsappChange}
          onToggleSameAsPhone={form.handleSamePhoneToggle}
          disabled={busy}
        />

        <AvatarUploadField
          avatarPreview={form.avatarPreview}
          onSelectFile={form.handleAvatarSelect}
          onRemove={form.handleAvatarRemove}
          onError={form.setError}
          disabled={busy}
        />

        <Textarea
          id={`${formId}-bio`}
          label="نبذة مختصرة (اختياري)"
          value={form.bio}
          onChange={(e) => form.setBio(e.target.value)}
          placeholder="خبرات الصنايعي أو الخدمات التي يقدمها…"
          rows={2}
          disabled={busy}
          className="min-h-20 text-base md:text-sm resize-none"
        />
      </form>
    </Modal>
  );
};
