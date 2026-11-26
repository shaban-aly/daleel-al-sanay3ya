"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  MapPin,
  Phone,
  Send,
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
} from "@/components/ui";
import { WhatsAppIcon } from "@/components/ui";
import { submitOnboardingAction } from "../actions";
import type {
  OnboardingActionState,
  OnboardingAreaOption,
  OnboardingCategoryOption,
} from "../types";
import { IdCardPrivacyNotice } from "./IdCardPrivacyNotice";
import { IdCardUploader } from "./IdCardUploader";

export interface OnboardingFormProps {
  categories: OnboardingCategoryOption[];
  areas: OnboardingAreaOption[];
  defaultName?: string;
}

const initialState: OnboardingActionState = {};

export function OnboardingForm({
  categories,
  areas,
  defaultName = "",
}: OnboardingFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitOnboardingAction,
    initialState
  );

  const [fullName, setFullName] = useState(defaultName);
  const [categoryId, setCategoryId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [phone, setPhone] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [isCompressingId, setIsCompressingId] = useState(false);

  function handleAction(formData: FormData) {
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
    if (idCardFile) {
      formData.set("idCard", idCardFile);
    } else {
      formData.delete("idCard");
    }
    return formAction(formData);
  }

  return (
    <Card className="p-4 sm:p-6 space-y-5">
      <div className="space-y-1.5 text-start">
        <h1 className="text-xl md:text-2xl font-bold leading-snug text-foreground">
          إكمال بيانات الصنايعي
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          أدخل بياناتك بدقة وارفع صورة وجه البطاقة لإرسال ملفك للمراجعة والحصول على شهر تجريبي مجاني عند القبول.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs sm:text-sm font-semibold text-danger"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={handleAction} className="space-y-4" noValidate>
        <Input
          name="fullName"
          label="الاسم الكامل (كما في البطاقة)"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="مثال: محمد أحمد محمود"
          required
          minLength={3}
          maxLength={100}
          icon={<User className="size-4" strokeWidth={2} />}
          error={state.fieldErrors?.fullName}
        />

        <div className="space-y-1.5">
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

        <div className="space-y-1.5">
          <Select value={areaId} onValueChange={setAreaId}>
            <SelectTrigger
              label="منطقة العمل الأساسية"
              error={state.fieldErrors?.areaId}
              helperText="اختر المنطقة التي تقدم فيها خدماتك بشكل أساسي."
            >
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
        </div>

        <Input
          name="phone"
          type="tel"
          label="رقم الموبايل للاتصال"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01012345678"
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
              placeholder="01012345678"
              required
              className="text-end tabular-nums"
              icon={<WhatsAppIcon className="size-4 text-action" />}
              error={state.fieldErrors?.whatsapp}
            />
          )}
        </div>

        <Textarea
          name="bio"
          label="نبذة مختصرة عن خبرتك (اختياري)"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="اكتب نبذة قصيرة عن أعمالك وسنوات خبرتك..."
          maxLength={500}
          helperText="بحد أقصى 500 حرف — تظهر للعملاء في صفحتك."
          error={state.fieldErrors?.bio}
        />

        <div className="space-y-3 pt-1">
          <IdCardPrivacyNotice />
          <IdCardUploader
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
          disabled={isCompressingId}
          loadingText="جاري إرسال الطلب..."
          icon={<Send className="size-4" strokeWidth={2} />}
          className="w-full"
        >
          إرسال البيانات للمراجعة
        </Button>
      </form>
    </Card>
  );
}
