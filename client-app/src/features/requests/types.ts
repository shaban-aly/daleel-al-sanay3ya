export type PreferredTimeOption = "today" | "tomorrow" | "asap";

export const PREFERRED_TIME_OPTIONS: Record<PreferredTimeOption, string> = {
  today: "اليوم",
  tomorrow: "غداً",
  asap: "في أقرب وقت (خلال ساعات العمل)",
};

export const PREFERRED_TIME_LIST: ReadonlyArray<{
  value: PreferredTimeOption;
  label: string;
}> = [
  { value: "asap", label: PREFERRED_TIME_OPTIONS.asap },
  { value: "today", label: PREFERRED_TIME_OPTIONS.today },
  { value: "tomorrow", label: PREFERRED_TIME_OPTIONS.tomorrow },
];

export const OTHER_CATEGORY_VALUE = "__other__";

export interface ServiceRequestFormInput {
  clientName: string;
  clientPhone: string;
  categoryId: string;
  isOtherCategory: boolean;
  customCategory: string;
  areaId: string;
  preferredTime: PreferredTimeOption;
  description: string;
  website?: string;
  captchaToken?: string;
}

export interface ServiceRequestFieldErrors {
  clientName?: string;
  clientPhone?: string;
  categoryId?: string;
  customCategory?: string;
  areaId?: string;
  preferredTime?: string;
  description?: string;
}

export interface ServiceRequestWhatsAppSummary {
  referenceCode: string;
  clientName: string;
  clientPhone: string;
  categoryLabel: string;
  areaLabel: string;
  preferredTimeLabel: string;
  description?: string;
}

export interface ServiceRequestSubmitResult {
  success: boolean;
  referenceCode?: string;
  summary?: ServiceRequestWhatsAppSummary;
  error?: string;
  fieldErrors?: ServiceRequestFieldErrors;
}
