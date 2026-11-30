"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import type { SearchAreaItem, SearchCategoryItem } from "@/features/search/types";
import { submitServiceRequestAction } from "../actions";
import {
  OTHER_CATEGORY_VALUE,
  PREFERRED_TIME_OPTIONS,
  type PreferredTimeOption,
  type ServiceRequestFieldErrors,
  type ServiceRequestWhatsAppSummary,
} from "../types";
import { resolveInitialArea, resolveInitialCategory } from "../utils";
import { validateServiceRequestInput } from "../validation";
import { RequestFormFields } from "./RequestFormFields";
import { RequestSuccessCard } from "./RequestSuccessCard";
import { RequestFormSubmitSection } from "./RequestFormSubmitSection";

const TURNSTILE_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();

interface RequestTechnicianFormProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  adminWhatsapp?: string;
}

export function RequestTechnicianForm({
  categories,
  areas,
  adminWhatsapp,
}: RequestTechnicianFormProps) {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");
  const areaParam = searchParams.get("area");
  const queryParam = searchParams.get("q");
  const formKey = `${categoryParam ?? ""}|${areaParam ?? ""}|${queryParam ?? ""}`;

  return (
    <RequestTechnicianFormInner
      key={formKey}
      categories={categories}
      areas={areas}
      adminWhatsapp={adminWhatsapp}
      categoryParam={categoryParam}
      areaParam={areaParam}
      queryParam={queryParam}
    />
  );
}

interface RequestTechnicianFormInnerProps extends RequestTechnicianFormProps {
  categoryParam: string | null;
  areaParam: string | null;
  queryParam: string | null;
}

function RequestTechnicianFormInner({
  categories,
  areas,
  adminWhatsapp,
  categoryParam,
  areaParam,
  queryParam,
}: RequestTechnicianFormInnerProps) {

  const initialCategory = React.useMemo(
    () => resolveInitialCategory(categoryParam, categories),
    [categoryParam, categories]
  );
  const initialArea = React.useMemo(
    () => resolveInitialArea(areaParam, areas),
    [areaParam, areas]
  );
  const initialDescription = React.useMemo(() => {
    const trimmedQ = queryParam?.trim() ?? "";
    if (!trimmedQ || initialCategory) return "";
    return `أبحث عن: ${trimmedQ.slice(0, 120)}`;
  }, [queryParam, initialCategory]);

  const honeypotId = React.useId();

  const [clientName, setClientName] = React.useState("");
  const [clientPhone, setClientPhone] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState(initialCategory);
  const [customCategory, setCustomCategory] = React.useState("");
  const [areaId, setAreaId] = React.useState(initialArea);
  const [preferredTime, setPreferredTime] =
    React.useState<PreferredTimeOption>("asap");
  const [description, setDescription] = React.useState(initialDescription);
  const [website, setWebsite] = React.useState("");
  const [captchaToken, setCaptchaToken] = React.useState("");
  const [captchaResetKey, setCaptchaResetKey] = React.useState(0);
  const [captchaError, setCaptchaError] = React.useState<string | null>(null);

  const [fieldErrors, setFieldErrors] =
    React.useState<ServiceRequestFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedSummary, setSubmittedSummary] =
    React.useState<ServiceRequestWhatsAppSummary | null>(null);

  const isOtherCategory = selectedCategory === OTHER_CATEGORY_VALUE;

  const clearError = (field: keyof ServiceRequestFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) setFormError(null);
  };

  const handleReset = () => {
    setClientName("");
    setClientPhone("");
    setSelectedCategory(initialCategory);
    setCustomCategory("");
    setAreaId(initialArea);
    setPreferredTime("asap");
    setDescription(initialDescription);
    setWebsite("");
    setCaptchaToken("");
    setCaptchaResetKey((prev) => prev + 1);
    setCaptchaError(null);
    setFieldErrors({});
    setFormError(null);
    setSubmittedSummary(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    setCaptchaError(null);

    const input = {
      clientName,
      clientPhone,
      categoryId: isOtherCategory ? "" : selectedCategory,
      isOtherCategory,
      customCategory,
      areaId,
      preferredTime,
      description,
      website,
      captchaToken,
    };

    const { data, fieldErrors: clientErrors, isValid } =
      validateServiceRequestInput(input);
    if (!isValid) {
      setFieldErrors(clientErrors);
      return;
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setCaptchaError("يرجى إتمام التحقق الأمني أولاً.");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await submitServiceRequestAction(input);

      if (result.success && result.referenceCode) {
        const categoryName = isOtherCategory
          ? data.customCategory || customCategory.trim()
          : categories.find((c) => c.id === data.categoryId)?.name || "تخصص محدد";
        const areaName =
          areas.find((a) => a.id === data.areaId)?.name || "السويس";

        setSubmittedSummary({
          referenceCode: result.referenceCode,
          clientName: data.clientName,
          clientPhone: data.clientPhone,
          categoryLabel: categoryName,
          areaLabel: areaName,
          preferredTimeLabel: PREFERRED_TIME_OPTIONS[data.preferredTime],
          description: data.description ?? undefined,
        });
        return;
      }

      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      setFormError(
        result.error || "تعذر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى."
      );
      setCaptchaToken("");
      setCaptchaResetKey((prev) => prev + 1);
    } catch {
      setFormError("حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى بعد قليل.");
      setCaptchaToken("");
      setCaptchaResetKey((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedSummary) {
    return (
      <RequestSuccessCard
        summary={submittedSummary}
        onReset={handleReset}
        adminWhatsapp={adminWhatsapp}
      />
    );
  }

  const makeSetter = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, field: keyof ServiceRequestFieldErrors) => (value: T) => {
    setter(value);
    clearError(field);
  };

  return (
    <section
      aria-labelledby="request-form-title"
      className="rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-5 text-start"
    >
      <div className="space-y-1">
        <h2 id="request-form-title" className="text-lg font-bold text-foreground">
          سجّل طلبك السريع
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          املأ البيانات الأساسية التالية وسيتم إعطاؤك رقماً مرجعياً فورياً لمتابعة الطلب.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-xl border border-danger bg-danger/10 px-4 py-3 text-xs sm:text-sm font-semibold text-danger leading-relaxed">
            {formError}
          </div>
        )}

        <div className="hidden" aria-hidden="true">
          <label htmlFor={honeypotId}>الموقع الإلكتروني</label>
          <input id={honeypotId} name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>

        <RequestFormFields
          categories={categories}
          areas={areas}
          clientName={clientName}
          clientPhone={clientPhone}
          selectedCategory={selectedCategory}
          customCategory={customCategory}
          areaId={areaId}
          preferredTime={preferredTime}
          description={description}
          fieldErrors={fieldErrors}
          isSubmitting={isSubmitting}
          onClientNameChange={makeSetter(setClientName, "clientName")}
          onClientPhoneChange={makeSetter(setClientPhone, "clientPhone")}
          onCategoryChange={(value) => {
            setSelectedCategory(value);
            if (value !== OTHER_CATEGORY_VALUE) {
              setCustomCategory("");
              clearError("customCategory");
            }
            clearError("categoryId");
          }}
          onCustomCategoryChange={makeSetter(setCustomCategory, "customCategory")}
          onAreaChange={makeSetter(setAreaId, "areaId")}
          onPreferredTimeChange={makeSetter(setPreferredTime, "preferredTime")}
          onDescriptionChange={makeSetter(setDescription, "description")}
        />

        <RequestFormSubmitSection
          turnstileSiteKey={TURNSTILE_SITE_KEY}
          captchaToken={captchaToken}
          captchaResetKey={captchaResetKey}
          captchaError={captchaError}
          isSubmitting={isSubmitting}
          onCaptchaTokenChange={(token) => {
            setCaptchaToken(token);
            if (token && captchaError) setCaptchaError(null);
          }}
        />
      </form>
    </section>
  );
}
