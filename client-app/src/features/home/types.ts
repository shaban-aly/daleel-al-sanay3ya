export interface HomeStats {
  technicians: number;
  categories: number;
  areas: number;
}

export const CONTACT_SUBJECT_OPTIONS = [
  "استفسار عام",
  "طلب مساعدة في العثور على صنايعي",
  "ملاحظة أو اقتراح",
  "إبلاغ عن مشكلة أو شكوى",
  "استفسار عن تسجيل صنايعي",
] as const;

export type ContactSubjectOption = (typeof CONTACT_SUBJECT_OPTIONS)[number];

export interface ContactFormInput {
  senderName: string;
  phone: string;
  subject: string;
  message: string;
  website?: string;
}

export interface ContactFieldErrors {
  senderName?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export interface ContactSubmitResult {
  success: boolean;
  error?: string;
  fieldErrors?: ContactFieldErrors;
}
