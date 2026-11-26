"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Lock,
  MapPin,
  Phone,
  Save,
  User,
} from "lucide-react";
import {
  Button,
  Card,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  WhatsAppIcon,
} from "@/components/ui";
import { sanitizePhoneNumber } from "@/lib/utils";
import { updateProfileAction } from "../actions";
import type {
  DashboardAreaOption,
  DashboardCategoryOption,
  ProfileUpdateActionState,
  TechnicianProfile,
} from "../types";
import { ProfileAvatarPicker } from "./ProfileAvatarPicker";

export interface ProfileEditFormProps {
  profile: TechnicianProfile;
  categories: DashboardCategoryOption[];
  areas: DashboardAreaOption[];
}

const initialState: ProfileUpdateActionState = {};

export function ProfileEditForm({
  profile,
  categories,
  areas,
}: ProfileEditFormProps) {
  const isApproved = profile.verification_status === "approved";

  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState
  );

  const localWhatsapp = sanitizePhoneNumber(profile.whatsapp);
  const localPhone = sanitizePhoneNumber(profile.phone);

  const [fullName, setFullName] = useState(profile.full_name);
  const [categoryId, setCategoryId] = useState(profile.category_id);
  const [areaId, setAreaId] = useState(profile.area_id);
  const [phone, setPhone] = useState(localPhone);
  const [sameAsPhone, setSameAsPhone] = useState(localWhatsapp === localPhone);
  const [whatsapp, setWhatsapp] = useState(localWhatsapp);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isCompressingAvatar, setIsCompressingAvatar] = useState(false);

  function handleAction(formData: FormData) {
    formData.set("areaId", areaId);
    formData.set("phone", phone);
    formData.set("bio", bio);
    if (!isApproved) {
      formData.set("fullName", fullName);
      formData.set("categoryId", categoryId);
    }
    if (sameAsPhone) {
      formData.set("sameAsPhone", "on");
      formData.delete("whatsapp");
    } else {
      formData.delete("sameAsPhone");
      formData.set("whatsapp", whatsapp);
    }
    if (avatarFile) {
      formData.set("avatar", avatarFile);
    } else {
      formData.delete("avatar");
    }
    return formAction(formData);
  }

  return (
    <Card className="p-4 md:p-5 space-y-5">
      <div className="space-y-1 text-start">
        <h2 className="text-lg font-bold text-foreground">تعديل بياناتي</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          حدّث أرقام التواصل والمنطقة والنبذة والصورة الشخصية، ويتم تحديث صفحتك في الدليل تلقائياً.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs sm:text-sm font-semibold text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action" strokeWidth={2} aria-hidden="true" />
          <span>{state.success}</span>
        </div>
      )}

      <form action={handleAction} className="space-y-4" noValidate>
        <ProfileAvatarPicker
          fullName={profile.full_name}
          currentAvatarPath={profile.avatar_url}
          disabled={isPending}
          error={state.fieldErrors?.avatar}
          onFileReady={setAvatarFile}
          onCompressingChange={setIsCompressingAvatar}
        />

        {isApproved ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-elevated/50 p-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Lock className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>الاسم الكامل (مقفول بعد الاعتماد)</span>
              </div>
              <p className="text-sm font-bold text-foreground">{profile.full_name}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <Lock className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>المهنة (مقفولة بعد الاعتماد)</span>
              </div>
              <p className="text-sm font-bold text-foreground">
                {profile.category?.name ?? "غير محددة"}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              name="fullName"
              label="الاسم الكامل"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={3}
              maxLength={100}
              icon={<User className="size-4" strokeWidth={2} />}
              error={state.fieldErrors?.fullName}
            />

            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger
                label="المهنة / التخصص"
                error={state.fieldErrors?.categoryId}
              >
                <span className="flex items-center gap-2 truncate">
                  <Briefcase className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                  <SelectValue placeholder="اختر المهنة" />
                </span>
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <Select value={areaId} onValueChange={setAreaId}>
          <SelectTrigger label="منطقة العمل" error={state.fieldErrors?.areaId}>
            <span className="flex items-center gap-2 truncate">
              <MapPin className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
              <SelectValue placeholder="اختر المنطقة" />
            </span>
          </SelectTrigger>
          <SelectContent>
            {areas.map((area) => (
              <SelectItem key={area.id} value={area.id}>
                {area.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          name="phone"
          type="tel"
          label="رقم الموبايل للاتصال"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          className="text-end tabular-nums"
          icon={<Phone className="size-4" strokeWidth={2} />}
          error={state.fieldErrors?.phone}
        />

        <div className="space-y-3 rounded-xl border border-border bg-elevated/60 p-3.5">
          <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <WhatsAppIcon className="size-4 text-action" />
              <span>رقم الواتساب هو نفس رقم الموبايل</span>
            </span>
            <input
              type="checkbox"
              checked={sameAsPhone}
              onChange={(e) => setSameAsPhone(e.target.checked)}
              className="size-4 accent-accent cursor-pointer"
            />
          </label>

          {!sameAsPhone && (
            <Input
              name="whatsapp"
              type="tel"
              label="رقم الواتساب"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              required
              className="text-end tabular-nums"
              icon={<WhatsAppIcon className="size-4 text-action" />}
              error={state.fieldErrors?.whatsapp}
            />
          )}
        </div>

        <Textarea
          name="bio"
          label="نبذة مختصرة عن خبرتك"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          helperText="بحد أقصى 500 حرف."
          error={state.fieldErrors?.bio}
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={isCompressingAvatar}
          loadingText="جاري حفظ التعديلات..."
          icon={<Save className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          حفظ التعديلات
        </Button>
      </form>
    </Card>
  );
}
