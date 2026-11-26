"use client";

import * as React from "react";
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import type { SearchAreaItem, SearchCategoryItem } from "@/features/search/types";
import {
  OTHER_CATEGORY_VALUE,
  PREFERRED_TIME_LIST,
  type PreferredTimeOption,
  type ServiceRequestFieldErrors,
} from "../types";
import { MAX_REQUEST_DESCRIPTION_LENGTH } from "../validation";

interface RequestFormFieldsProps {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
  clientName: string;
  clientPhone: string;
  selectedCategory: string;
  customCategory: string;
  areaId: string;
  preferredTime: PreferredTimeOption;
  description: string;
  fieldErrors: ServiceRequestFieldErrors;
  isSubmitting: boolean;
  onClientNameChange: (value: string) => void;
  onClientPhoneChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onCustomCategoryChange: (value: string) => void;
  onAreaChange: (value: string) => void;
  onPreferredTimeChange: (value: PreferredTimeOption) => void;
  onDescriptionChange: (value: string) => void;
}

export function RequestFormFields({
  categories,
  areas,
  clientName,
  clientPhone,
  selectedCategory,
  customCategory,
  areaId,
  preferredTime,
  description,
  fieldErrors,
  isSubmitting,
  onClientNameChange,
  onClientPhoneChange,
  onCategoryChange,
  onCustomCategoryChange,
  onAreaChange,
  onPreferredTimeChange,
  onDescriptionChange,
}: RequestFormFieldsProps) {
  const categoryTriggerId = React.useId();
  const areaTriggerId = React.useId();
  const descriptionId = React.useId();
  const isOtherCategory = selectedCategory === OTHER_CATEGORY_VALUE;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="الاسم"
          name="clientName"
          type="text"
          autoComplete="name"
          maxLength={100}
          placeholder="مثال: أحمد محمود"
          value={clientName}
          disabled={isSubmitting}
          error={fieldErrors.clientName}
          onChange={(e) => onClientNameChange(e.target.value)}
        />

        <Input
          label="رقم الموبايل / واتساب"
          name="clientPhone"
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          placeholder="010xxxxxxxx"
          value={clientPhone}
          disabled={isSubmitting}
          error={fieldErrors.clientPhone}
          onChange={(e) => onClientPhoneChange(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          dir="rtl"
          value={selectedCategory}
          disabled={isSubmitting}
          onValueChange={onCategoryChange}
        >
          <SelectTrigger
            id={categoryTriggerId}
            label="التخصص / المهنة المطلوبة"
            error={fieldErrors.categoryId}
          >
            <SelectValue placeholder="اختر التخصص المطلوب" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
            <SelectSeparator />
            <SelectItem value={OTHER_CATEGORY_VALUE}>
              تخصص آخر (اكتبه يدوياً)
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          dir="rtl"
          value={areaId}
          disabled={isSubmitting}
          onValueChange={onAreaChange}
        >
          <SelectTrigger
            id={areaTriggerId}
            label="المنطقة في السويس"
            error={fieldErrors.areaId}
          >
            <SelectValue placeholder="اختر المنطقة أو الحي" />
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

      {isOtherCategory && (
        <Input
          label="اكتب التخصص المطلوب"
          name="customCategory"
          type="text"
          maxLength={100}
          placeholder="مثال: صيانة فلاتر مياه، تركيب زجاج سيكوريت..."
          value={customCategory}
          disabled={isSubmitting}
          error={fieldErrors.customCategory}
          onChange={(e) => onCustomCategoryChange(e.target.value)}
        />
      )}

      <div className="space-y-1.5">
        <span className="block text-sm font-semibold text-foreground select-none">
          الوقت المفضل للتواصل
        </span>
        <div
          role="radiogroup"
          aria-label="الوقت المفضل للتواصل"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          {PREFERRED_TIME_LIST.map((option) => {
            const isSelected = preferredTime === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isSubmitting}
                onClick={() => onPreferredTimeChange(option.value)}
                className={`min-h-12 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer select-none text-center ${
                  isSelected
                    ? "border-accent bg-accent text-on-accent shadow-2xs"
                    : "border-border-strong bg-elevated text-foreground hover:border-accent"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {fieldErrors.preferredTime && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {fieldErrors.preferredTime}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={descriptionId}
            className="text-sm font-semibold text-foreground select-none"
          >
            وصف المشكلة (اختياري)
          </label>
          <span
            dir="ltr"
            className="text-xs font-semibold tabular-nums text-muted-foreground"
          >
            {description.length} / {MAX_REQUEST_DESCRIPTION_LENGTH}
          </span>
        </div>
        <Textarea
          id={descriptionId}
          name="description"
          rows={3}
          maxLength={MAX_REQUEST_DESCRIPTION_LENGTH}
          placeholder="اكتب تفاصيل العطل أو الشغل المطلوب لتسهيل الترشيح..."
          value={description}
          disabled={isSubmitting}
          error={fieldErrors.description}
          onChange={(e) => onDescriptionChange(e.target.value)}
        />
      </div>
    </>
  );
}
