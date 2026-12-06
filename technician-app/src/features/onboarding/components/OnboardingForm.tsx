"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Briefcase, Camera, MapPin, Send, User } from "lucide-react";
import {
  AvatarPicker, Button, Card, Input, Select, SelectContent,
  SelectItem, SelectTrigger, SelectValue, Textarea,
} from "@/components/ui";
import { sanitizeEgyptianPhone, sanitizeEgyptianWhatsapp } from "@/lib/utils";
import { submitOnboardingAction } from "../actions";
import type { OnboardingActionState, OnboardingAreaOption, OnboardingCategoryOption } from "../types";
import { IdCardPrivacyNotice } from "./IdCardPrivacyNotice";
import { IdCardUploader } from "./IdCardUploader";
import { OnboardingContactFields } from "./OnboardingContactFields";
import { OnboardingGuideAside } from "./OnboardingGuideAside";

export interface OnboardingFormProps {
  categories: OnboardingCategoryOption[];
  areas: OnboardingAreaOption[];
  defaultName?: string;
  adminWhatsapp?: string;
}

const initialState: OnboardingActionState = {};
const BIO_MAX = 500;
const UPLOAD_CONNECTION_ERROR =
  "حدث خطأ في الاتصال أثناء رفع الصورة، يرجى التأكد من الإنترنت والمحاولة مرة أخرى";

export function OnboardingForm({ categories, areas, defaultName = "", adminWhatsapp }: OnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    async (prevState: OnboardingActionState, formData: FormData) => {
      try {
        return await submitOnboardingAction(prevState, formData);
      } catch (err) {
        if (err && typeof err === "object" && "digest" in err && String(err.digest).startsWith("NEXT_REDIRECT")) {
          throw err;
        }
        return { error: UPLOAD_CONNECTION_ERROR };
      }
    },
    initialState
  );
  const [fullName, setFullName] = useState(defaultName);
  const [categoryId, setCategoryId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [phone, setPhone] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isCompressingAvatar, setIsCompressingAvatar] = useState(false);
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [isCompressingId, setIsCompressingId] = useState(false);
  const [clientErrors, setClientErrors] = useState<{ phone?: string; whatsapp?: string }>({});

  const suppressUnloadRef = useRef(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLButtonElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const avatarTriggerRef = useRef<HTMLButtonElement>(null);
  const idCardRef = useRef<HTMLButtonElement>(null);

  const hasUnsavedChanges =
    fullName.trim() !== defaultName.trim() ||
    Boolean(categoryId || areaId || phone.trim() || whatsapp.trim() || bio.trim() || avatarFile || idCardFile);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (suppressUnloadRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (state.error || state.fieldErrors) suppressUnloadRef.current = false;
    const errors = state.fieldErrors;
    if (!errors) return;
    if (errors.fullName) fullNameRef.current?.focus();
    else if (errors.categoryId) categoryRef.current?.focus();
    else if (errors.areaId) areaRef.current?.focus();
    else if (errors.phone) phoneRef.current?.focus();
    else if (errors.whatsapp) whatsappRef.current?.focus();
    else if (errors.bio) bioRef.current?.focus();
    else if (errors.avatar) avatarTriggerRef.current?.focus();
    else if (errors.idCard) idCardRef.current?.focus();
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const nextErrors: { phone?: string; whatsapp?: string } = {};
    const validPhone = sanitizeEgyptianPhone(phone);
    if (!validPhone) {
      nextErrors.phone = "يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
    }
    const whatsappSource = sameAsPhone ? (validPhone ?? phone) : whatsapp;
    if (!sanitizeEgyptianWhatsapp(whatsappSource)) {
      if (sameAsPhone && !nextErrors.phone) {
        nextErrors.whatsapp = "يرجى إدخال رقم موبايل صحيح لاستخدامه في الواتساب.";
      } else if (!sameAsPhone) {
        nextErrors.whatsapp = "يرجى إدخال رقم واتساب مصري صحيح.";
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      setClientErrors(nextErrors);
      if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      return;
    }
    setClientErrors({});
  }

  function handleAction(formData: FormData) {
    suppressUnloadRef.current = true;
    formData.set("fullName", fullName);
    formData.set("categoryId", categoryId);
    formData.set("areaId", areaId);
    formData.set("phone", phone);
    if (sameAsPhone) {
      formData.set("sameAsPhone", "on");
      formData.delete("whatsapp");
    } else {
      formData.delete("sameAsPhone");
      formData.set("whatsapp", whatsapp);
    }
    formData.set("bio", bio);
    if (avatarFile) formData.set("avatar", avatarFile);
    else formData.delete("avatar");
    if (idCardFile) formData.set("idCard", idCardFile);
    else formData.delete("idCard");
    return formAction(formData);
  }

  return (
    <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
      <div className="lg:col-span-7">
        <Card className="p-4 sm:p-6 space-y-5">
          {state.error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger-text">
              <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={handleAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              ref={fullNameRef}
              name="fullName"
              label="الاسم الكامل (كما في البطاقة)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: محمد أحمد محمود…"
              required
              minLength={3}
              maxLength={100}
              autoComplete="name"
              icon={<User className="size-4" strokeWidth={2} />}
              error={state.fieldErrors?.fullName}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger ref={categoryRef} label="المهنة / التخصص" error={state.fieldErrors?.categoryId}>
                    <span className="flex items-center gap-2 truncate">
                      <Briefcase className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                      <SelectValue placeholder="اختر المهنة…" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0">
                <Select value={areaId} onValueChange={setAreaId}>
                  <SelectTrigger
                    ref={areaRef}
                    label="منطقة العمل الأساسية"
                    error={state.fieldErrors?.areaId}
                    helperText="المنطقة التي تقدم فيها خدماتك أساساً."
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                      <SelectValue placeholder="اختر المنطقة…" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {areas.map((area) => (
                      <SelectItem key={area.id} value={area.id}>{area.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p className="flex items-center gap-1.5 text-xs font-semibold text-warning-text leading-relaxed">
              <AlertCircle className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>ملاحظة: الاسم الكامل والمهنة يُقفَلان تلقائياً بعد اعتماد البطاقة.</span>
            </p>

            <OnboardingContactFields
              phone={phone}
              whatsapp={whatsapp}
              sameAsPhone={sameAsPhone}
              phoneRef={phoneRef}
              whatsappRef={whatsappRef}
              phoneError={clientErrors.phone ?? state.fieldErrors?.phone}
              whatsappError={clientErrors.whatsapp ?? state.fieldErrors?.whatsapp}
              onPhoneChange={(val) => {
                setPhone(val);
                if (clientErrors.phone) setClientErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              onWhatsappChange={(val) => {
                setWhatsapp(val);
                if (clientErrors.whatsapp) setClientErrors((prev) => ({ ...prev, whatsapp: undefined }));
              }}
              onSameAsPhoneChange={(checked) => {
                setSameAsPhone(checked);
                setClientErrors((prev) => ({ ...prev, whatsapp: undefined }));
              }}
            />

            <div className="space-y-1.5">
              <Textarea
                ref={bioRef}
                name="bio"
                label="نبذة مختصرة عن خبرتك (اختياري)"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="اكتب نبذة قصيرة عن أعمالك وسنوات خبرتك…"
                maxLength={BIO_MAX}
                autoComplete="off"
                error={state.fieldErrors?.bio}
              />
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>تظهر للعملاء في صفحتك التعريفية.</span>
                <span dir="ltr" className="tabular-nums font-semibold shrink-0">{bio.length} / {BIO_MAX}</span>
              </div>
            </div>

            <AvatarPicker
              fullName={fullName}
              label="الصورة الشخصية (اختياري)"
              buttonLabel="اختيار صورة شخصية"
              disabled={isPending}
              error={state.fieldErrors?.avatar}
              triggerRef={avatarTriggerRef}
              onFileReady={setAvatarFile}
              onCompressingChange={setIsCompressingAvatar}
            />

            <div className="space-y-3 pt-1">
              <div className="lg:hidden space-y-2.5">
                <IdCardPrivacyNotice />
                <div className="flex items-start gap-2 rounded-xl border border-border bg-elevated px-3.5 py-2.5 text-xs text-muted-foreground leading-relaxed">
                  <Camera className="size-4 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
                  <span>نصائح سريعة لوضوح البطاقة: إضاءة جيدة • كافة الزوايا ظاهرة • بدون انعكاس</span>
                </div>
              </div>
              <IdCardUploader
                triggerRef={idCardRef}
                disabled={isPending}
                error={state.fieldErrors?.idCard}
                onFileReady={setIdCardFile}
                onCompressingChange={setIsCompressingId}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isPending}
              disabled={isCompressingId || isCompressingAvatar}
              loadingText="جاري إرسال الطلب…"
              icon={<Send className="size-4" strokeWidth={2} />}
              className="w-full"
            >
              إرسال البيانات للمراجعة
            </Button>
          </form>
        </Card>
      </div>

      <div className="lg:col-span-5">
        <OnboardingGuideAside adminWhatsapp={adminWhatsapp} />
      </div>
    </div>
  );
}
