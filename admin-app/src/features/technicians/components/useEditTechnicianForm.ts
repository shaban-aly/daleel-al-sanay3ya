"use client";

import * as React from "react";
import { validateImageFile } from "@/lib/storage";
import { sanitizePhoneNumber } from "@/lib/utils";
import { uploadAdminAvatar } from "../avatar-upload";
import { cleanupOrphanedAdminAvatarAction } from "../management-actions";
import { validateTechnicianFormFields } from "../utils";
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
  const uploadedAvatarRef = React.useRef<{
    file: File;
    uploadedPath: string;
  } | null>(null);
  const awaitingSaveResultRef = React.useRef(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setErrorState] = React.useState<string | null>(null);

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

  const setError = React.useCallback((message: string | null) => {
    if (awaitingSaveResultRef.current && message) {
      awaitingSaveResultRef.current = false;
      uploadedAvatarRef.current = null;
    }
    setErrorState(message);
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
      uploadedAvatarRef.current = null;
      awaitingSaveResultRef.current = false;
      setErrorState(null);
    } else if (!currentKey) {
      revokePreview();
      if (
        uploadedAvatarRef.current &&
        uploadedAvatarRef.current.uploadedPath === technician?.avatar_url
      ) {
        uploadedAvatarRef.current = null;
      } else {
        cleanupPendingUpload();
      }
      awaitingSaveResultRef.current = false;
    }
    prevOpenKeyRef.current = currentKey;
  }, [isOpen, technician, revokePreview, cleanupPendingUpload]);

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
    if (!validation.ok) return setErrorState(validation.error);
    setErrorState(null);
    if (uploadedAvatarRef.current && uploadedAvatarRef.current.file !== file) {
      cleanupPendingUpload();
    }
    revokePreview();
    const nextUrl = URL.createObjectURL(file);
    avatarPreviewRef.current = nextUrl;
    setAvatarFile(file);
    setObjectPreviewUrl(nextUrl);
    setAvatarRemoved(false);
  };

  const handleAvatarRemove = () => {
    cleanupPendingUpload();
    revokePreview();
    setAvatarFile(null);
    setObjectPreviewUrl(null);
    setAvatarRemoved(true);
  };

  const buildValidatedPayload = async (): Promise<EditTechnicianPayload | null> => {
    if (!technician) return null;
    setErrorState(null);

    const fieldError = validateTechnicianFormFields({
      fullName,
      categoryId,
      areaId,
      phone,
      whatsapp,
      bio,
    });
    if (fieldError) {
      setErrorState(fieldError);
      return null;
    }

    setIsUploading(true);
    try {
      let finalAvatarUrl: string | null = avatarRemoved
        ? null
        : technician.avatar_url;
      if (avatarFile) {
        if (uploadedAvatarRef.current?.file === avatarFile) {
          finalAvatarUrl = uploadedAvatarRef.current.uploadedPath;
        } else {
          const uploadRes = await uploadAdminAvatar(avatarFile);
          if (!uploadRes.ok) {
            setErrorState(uploadRes.error);
            return null;
          }
          uploadedAvatarRef.current = {
            file: avatarFile,
            uploadedPath: uploadRes.filePath,
          };
          finalAvatarUrl = uploadRes.filePath;
        }
        awaitingSaveResultRef.current = true;
      } else {
        awaitingSaveResultRef.current = false;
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
