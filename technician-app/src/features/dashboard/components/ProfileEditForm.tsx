"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, Briefcase, CheckCircle2, MapPin, Phone, RotateCcw, Save, User } from "lucide-react";
import { Button, Card, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea, WhatsAppIcon } from "@/components/ui";
import { sanitizeEgyptianPhone, sanitizeEgyptianWhatsapp, sanitizePhoneNumber } from "@/lib/utils";
import { updateProfileAction } from "../profile-actions";
import type { DashboardAreaOption, DashboardCategoryOption, ProfileUpdateActionState, TechnicianProfile } from "../types";
import { ProfileIdentitySidebar } from "./ProfileIdentitySidebar";

export interface ProfileEditFormProps {
  profile: TechnicianProfile;
  categories: DashboardCategoryOption[];
  areas: DashboardAreaOption[];
  adminWhatsapp?: string;
}

const initialState: ProfileUpdateActionState = {};
const PHONE_ERR = "يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
const WA_ERR = "يرجى إدخال رقم واتساب مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
const UPLOAD_CONNECTION_ERROR =
  "حدث خطأ في الاتصال أثناء رفع الصورة، يرجى التأكد من الإنترنت والمحاولة مرة أخرى";

export function ProfileEditForm({ profile, categories, areas, adminWhatsapp }: ProfileEditFormProps) {
  const isApproved = profile.verification_status === "approved";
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
  const [avatarResetKey, setAvatarResetKey] = useState(0);
  const [isCompressingAvatar, setIsCompressingAvatar] = useState(false);
  const [clientErrors, setClientErrors] = useState<{ phone?: string; whatsapp?: string }>({});

  const [state, formAction, isPending] = useActionState(
    async (prev: ProfileUpdateActionState, formData: FormData) => {
      try {
        const res = await updateProfileAction(prev, formData);
        if (res.success) {
          setAvatarFile(null);
          setAvatarResetKey((k) => k + 1);
          const nextPhone = sanitizePhoneNumber(String(formData.get("phone") || phone));
          const useSame = formData.get("sameAsPhone") === "on";
          setPhone(nextPhone);
          setSameAsPhone(useSame);
          setWhatsapp(useSame ? nextPhone : sanitizePhoneNumber(String(formData.get("whatsapp") || whatsapp)));
          setBio(String(formData.get("bio") ?? bio).trim());
          if (!isApproved) setFullName(String(formData.get("fullName") ?? fullName).trim());
        }
        return res;
      } catch (err) {
        if (err && typeof err === "object" && "digest" in err && String(err.digest).startsWith("NEXT_REDIRECT")) throw err;
        return { error: UPLOAD_CONNECTION_ERROR };
      }
    },
    initialState
  );

  const isSubmittingRef = useRef(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const areaTriggerRef = useRef<HTMLButtonElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const avatarTriggerRef = useRef<HTMLButtonElement>(null);

  const isDirty =
    fullName.trim() !== profile.full_name ||
    categoryId !== profile.category_id ||
    areaId !== profile.area_id ||
    sanitizePhoneNumber(phone) !== localPhone ||
    sameAsPhone !== (localWhatsapp === localPhone) ||
    (!sameAsPhone && sanitizePhoneNumber(whatsapp) !== localWhatsapp) ||
    bio.trim() !== (profile.bio ?? "").trim() ||
    (avatarFile !== null && !state.success);

  useEffect(() => {
    isSubmittingRef.current = false;
  }, [state]);

  useEffect(() => {
    const e = state.fieldErrors;
    if (!e) return;
    if (e.fullName) fullNameRef.current?.focus();
    else if (e.categoryId) categoryTriggerRef.current?.focus();
    else if (e.areaId) areaTriggerRef.current?.focus();
    else if (e.phone) phoneRef.current?.focus();
    else if (e.whatsapp) whatsappRef.current?.focus();
    else if (e.bio) bioRef.current?.focus();
    else if (e.avatar) { avatarTriggerRef.current?.focus(); avatarTriggerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }
  }, [state.fieldErrors]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isSubmittingRef.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function handleResetChanges() {
    setFullName(profile.full_name);
    setCategoryId(profile.category_id);
    setAreaId(profile.area_id);
    setPhone(localPhone);
    setSameAsPhone(localWhatsapp === localPhone);
    setWhatsapp(localWhatsapp);
    setBio(profile.bio ?? "");
    setAvatarFile(null);
    setAvatarResetKey((k) => k + 1);
    setClientErrors({});
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const nextErrors: { phone?: string; whatsapp?: string } = {};
    if (!sanitizeEgyptianPhone(phone)) nextErrors.phone = PHONE_ERR;
    if (!sameAsPhone && !sanitizeEgyptianWhatsapp(whatsapp)) nextErrors.whatsapp = WA_ERR;
    if (nextErrors.phone || nextErrors.whatsapp) {
      event.preventDefault();
      setClientErrors(nextErrors);
      if (nextErrors.phone) phoneRef.current?.focus();
      else whatsappRef.current?.focus();
      return;
    }
    setClientErrors({});
  }

  function handleAction(formData: FormData) {
    isSubmittingRef.current = true;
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
    if (avatarFile) formData.set("avatar", avatarFile);
    else formData.delete("avatar");
    return formAction(formData);
  }

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start space-y-5 lg:space-y-0">
      <ProfileIdentitySidebar
        profile={profile}
        isApproved={isApproved}
        isPending={isPending}
        avatarError={state.fieldErrors?.avatar}
        avatarResetKey={avatarResetKey}
        avatarTriggerRef={avatarTriggerRef}
        adminWhatsapp={adminWhatsapp}
        onFileReady={setAvatarFile}
        onCompressingChange={setIsCompressingAvatar}
      />

      <Card className="lg:col-span-8 p-4 md:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 text-start">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">بيانات التواصل والعمل</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              يتم تحديث صفحتك في الدليل العام تلقائياً فور حفظ التعديلات.
            </p>
          </div>
          {isDirty && (
            <span className="inline-flex items-center rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs font-bold text-warning-text">
              تعديلات غير محفوظة
            </span>
          )}
        </div>

        {state.error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs sm:text-sm font-semibold text-danger-text">
            <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        )}

        {state.success && (
          <div role="status" aria-live="polite" className="flex items-start gap-2 rounded-xl border border-action/40 bg-action/15 p-3 text-xs sm:text-sm font-semibold text-foreground">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-action-text" strokeWidth={2} aria-hidden="true" />
            <span>{state.success}</span>
          </div>
        )}

        <form action={handleAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
          {!isApproved && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                ref={fullNameRef} name="fullName" label="الاسم الكامل" autoComplete="name"
                value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={3} maxLength={100}
                icon={<User className="size-4" strokeWidth={2} />} error={state.fieldErrors?.fullName}
              />
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger ref={categoryTriggerRef} label="المهنة / التخصص" error={state.fieldErrors?.categoryId}>
                  <span className="flex items-center gap-2 truncate">
                    <Briefcase className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                    <SelectValue placeholder="اختر المهنة…" />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select value={areaId} onValueChange={setAreaId}>
              <SelectTrigger ref={areaTriggerRef} label="منطقة العمل" error={state.fieldErrors?.areaId}>
                <span className="flex items-center gap-2 truncate">
                  <MapPin className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                  <SelectValue placeholder="اختر المنطقة…" />
                </span>
              </SelectTrigger>
              <SelectContent>
                {areas.map((area) => <SelectItem key={area.id} value={area.id}>{area.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input
              ref={phoneRef} name="phone" type="tel" label="رقم الموبايل للاتصال" autoComplete="tel"
              value={phone} required className="text-end tabular-nums"
              onChange={(e) => { setPhone(e.target.value); if (clientErrors.phone) setClientErrors((p) => ({ ...p, phone: undefined })); }}
              icon={<Phone className="size-4" strokeWidth={2} />} error={clientErrors.phone ?? state.fieldErrors?.phone}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-elevated/60 p-3.5">
            <label className="flex min-h-11 items-center justify-between gap-3 cursor-pointer select-none">
              <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <WhatsAppIcon className="size-4 text-action-text" />
                <span>رقم الواتساب هو نفس رقم الموبايل</span>
              </span>
              <input
                type="checkbox" checked={sameAsPhone}
                onChange={(e) => { setSameAsPhone(e.target.checked); if (e.target.checked && clientErrors.whatsapp) setClientErrors((p) => ({ ...p, whatsapp: undefined })); }}
                className="size-4 accent-accent cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              />
            </label>
            {!sameAsPhone && (
              <Input
                ref={whatsappRef} name="whatsapp" type="tel" label="رقم الواتساب" autoComplete="tel"
                value={whatsapp} required className="text-end tabular-nums"
                onChange={(e) => { setWhatsapp(e.target.value); if (clientErrors.whatsapp) setClientErrors((p) => ({ ...p, whatsapp: undefined })); }}
                icon={<WhatsAppIcon className="size-4 text-action-text" />} error={clientErrors.whatsapp ?? state.fieldErrors?.whatsapp}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <Textarea
              ref={bioRef} name="bio" label="نبذة مختصرة عن خبرتك" autoComplete="off"
              value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500}
              placeholder="اكتب نبذة واضحة عن خبرتك ونوعية الأعطال التي تنفذها…" error={state.fieldErrors?.bio}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>بحد أقصى <span dir="ltr" className="tabular-nums">500</span> حرف.</span>
              <span dir="ltr" className="tabular-nums font-semibold">{bio.length} / 500</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit" variant="primary" isLoading={isPending} disabled={isCompressingAvatar}
              loadingText="جاري حفظ التعديلات…" icon={<Save className="size-4" strokeWidth={2} />}
              className="w-full sm:w-auto sm:min-w-48"
            >
              حفظ التعديلات
            </Button>
            {isDirty && (
              <Button
                type="button" variant="secondary" disabled={isPending || isCompressingAvatar}
                onClick={handleResetChanges} icon={<RotateCcw className="size-4" strokeWidth={2} />}
                className="min-h-11 w-full sm:w-auto"
              >
                تراجع عن التعديلات
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
