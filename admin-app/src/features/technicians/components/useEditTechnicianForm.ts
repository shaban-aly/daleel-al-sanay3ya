"use client";

import * as React from "react";
import { validateImageFile } from "@/lib/storage";
import { sanitizePhoneNumber } from "@/lib/utils";
import { uploadAdminAvatar } from "../avatar-upload";
import type { TechnicianListItem } from "../types";
import type { EditTechnicianPayload } from "./EditTechnicianModal";

export function useEditTechnicianForm(
  isOpen: boolean,
  technician: TechnicianListItem | null
) {
  const [fullName, setFullName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [areaId, setAreaId] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [isSameAsPhone, setIsSameAsPhone] = React.useState(true);
  const [bio, setBio] = React.useState("");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [objectPreviewUrl, setObjectPreviewUrl] = React.useState<string | null>(
    null
  );
  const [avatarRemoved, setAvatarRemoved] = React.useState(false);
  const avatarPreviewRef = React.useRef<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const revokePreview = React.useCallback(() => {
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
      avatarPreviewRef.current = null;
    }
  }, []);

  const prevOpenKeyRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    const currentKey = isOpen && technician ? technician.id : null;
    if (currentKey && currentKey !== prevOpenKeyRef.current && technician) {
      const normalizedPhone = sanitizePhoneNumber(technician.phone || "");
      const normalizedWhatsapp = sanitizePhoneNumber(
        technician.whatsapp || technician.phone || ""
      );
      setFullName(technician.full_name || "");
      setCategoryId(technician.category_id || "");
      setAreaId(technician.area_id || "");
      setPhone(normalizedPhone);
      setWhatsapp(normalizedWhatsapp);
      setIsSameAsPhone(
        Boolean(
          normalizedPhone &&
            normalizedWhatsapp &&
            normalizedPhone === normalizedWhatsapp
        )
      );
      setBio(technician.bio || "");
      revokePreview();
      setAvatarFile(null);
      setObjectPreviewUrl(null);
      setAvatarRemoved(false);
      setError(null);
    } else if (!currentKey) {
      revokePreview();
    }
    prevOpenKeyRef.current = currentKey;
  }, [isOpen, technician, revokePreview]);

  React.useEffect(() => () => revokePreview(), [revokePreview]);

  const avatarPreview = objectPreviewUrl
    ? objectPreviewUrl
    : !avatarRemoved
      ? (technician?.full_avatar_url ?? null)
      : null;

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (isSameAsPhone) setWhatsapp(val);
  };

  const handleSamePhoneToggle = (checked: boolean) => {
    setIsSameAsPhone(checked);
    if (checked) setWhatsapp(phone);
  };

  const handleWhatsappChange = (val: string) => {
    setWhatsapp(val);
    if (isSameAsPhone) setIsSameAsPhone(false);
  };

  const handleAvatarSelect = (file: File) => {
    const validation = validateImageFile(file);
    if (!validation.ok) return setError(validation.error);
    setError(null);
    revokePreview();
    const nextUrl = URL.createObjectURL(file);
    avatarPreviewRef.current = nextUrl;
    setAvatarFile(file);
    setObjectPreviewUrl(nextUrl);
    setAvatarRemoved(false);
  };

  const handleAvatarRemove = () => {
    revokePreview();
    setAvatarFile(null);
    setObjectPreviewUrl(null);
    setAvatarRemoved(true);
  };

  const buildValidatedPayload = async (): Promise<EditTechnicianPayload | null> => {
    if (!technician) return null;
    setError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError("يرجى إدخال اسم الصنايعي الكامل (حرفان على الأقل)");
      return null;
    }
    if (!categoryId) {
      setError("يرجى اختيار مهنة الصنايعي");
      return null;
    }
    if (!areaId) {
      setError("يرجى اختيار المنطقة التابع لها");
      return null;
    }
    if (!phone.trim()) {
      setError("يرجى إدخال رقم هاتف الصنايعي");
      return null;
    }
    if (!whatsapp.trim()) {
      setError("يرجى إدخال رقم الواتساب");
      return null;
    }

    setIsUploading(true);
    try {
      let finalAvatarUrl: string | null = avatarRemoved
        ? null
        : technician.avatar_url;
      if (avatarFile) {
        const uploadRes = await uploadAdminAvatar(avatarFile);
        if (!uploadRes.ok) {
          setError(uploadRes.error);
          return null;
        }
        finalAvatarUrl = uploadRes.filePath;
      }

      return {
        fullName: fullName.trim(),
        categoryId,
        areaId,
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        bio: bio.trim() || null,
        avatarUrl: finalAvatarUrl,
      };
    } finally {
      setIsUploading(false);
    }
  };

  return {
    fullName,
    setFullName,
    categoryId,
    setCategoryId,
    areaId,
    setAreaId,
    phone,
    whatsapp,
    isSameAsPhone,
    bio,
    setBio,
    avatarPreview,
    isUploading,
    error,
    setError,
    revokePreview,
    handlePhoneChange,
    handleSamePhoneToggle,
    handleWhatsappChange,
    handleAvatarSelect,
    handleAvatarRemove,
    buildValidatedPayload,
  };
}
