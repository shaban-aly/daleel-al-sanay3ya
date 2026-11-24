"use client";

import * as React from "react";
import { CheckCircle2, RotateCcw, Send } from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { submitContactMessageAction } from "../actions";
import { CONTACT_SUBJECT_OPTIONS, type ContactFieldErrors } from "../types";
import { MAX_CONTACT_MESSAGE_LENGTH, validateContactInput } from "../validation";

export function ContactForm() {
  const messageId = React.useId();
  const subjectId = React.useId();
  const honeypotId = React.useId();

  const [senderName, setSenderName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [subject, setSubject] = React.useState<string>(CONTACT_SUBJECT_OPTIONS[0]);
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<ContactFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const clearError = (field: keyof ContactFieldErrors) => {
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (formError) setFormError(null);
  };

  const handleReset = () => {
    setSenderName("");
    setPhone("");
    setSubject(CONTACT_SUBJECT_OPTIONS[0]);
    setMessage("");
    setWebsite("");
    setFieldErrors({});
    setFormError(null);
    setIsSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const { fieldErrors: clientErrors, isValid } = validateContactInput({
      senderName,
      phone,
      subject,
      message,
    });
    if (!isValid) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const result = await submitContactMessageAction({
        senderName,
        phone,
        subject,
        message,
        website,
      });

      if (result.success) {
        setIsSubmitted(true);
        return;
      }

      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      setFormError(result.error || "تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى.");
    } catch {
      setFormError("حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى بعد قليل.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center text-center py-8 px-4 space-y-4"
      >
        <div className="flex size-14 items-center justify-center rounded-2xl bg-action/15 text-action">
          <CheckCircle2 className="size-8" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h3 className="text-lg font-bold text-foreground">تم إرسال رسالتك بنجاح</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            شكراً لتواصلك مع فريق دليل الصنايعية بالسويس. سنراجع رسالتك ونتواصل معك في أقرب وقت.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={handleReset}
          icon={<RotateCcw className="size-4" strokeWidth={2} />}
        >
          إرسال رسالة أخرى
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 text-start">
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-danger bg-danger/10 px-4 py-3 text-xs sm:text-sm font-semibold text-danger leading-relaxed"
        >
          {formError}
        </div>
      )}

      {/* حقل فخ مخفي لمنع الإرسال الآلي */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={honeypotId}>الموقع الإلكتروني</label>
        <input
          id={honeypotId}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="الاسم بالكامل"
          name="senderName"
          type="text"
          autoComplete="name"
          maxLength={100}
          placeholder="مثال: محمد أحمد علي"
          value={senderName}
          disabled={isSubmitting}
          error={fieldErrors.senderName}
          onChange={(e) => {
            setSenderName(e.target.value);
            clearError("senderName");
          }}
        />
        <Input
          label="رقم الموبايل أو الواتساب"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={20}
          placeholder="010xxxxxxxx"
          value={phone}
          disabled={isSubmitting}
          error={fieldErrors.phone}
          onChange={(e) => {
            setPhone(e.target.value);
            clearError("phone");
          }}
        />
      </div>

      <Select
        dir="rtl"
        value={subject}
        disabled={isSubmitting}
        onValueChange={(value) => {
          setSubject(value);
          clearError("subject");
        }}
      >
        <SelectTrigger id={subjectId} label="موضوع الرسالة" error={fieldErrors.subject}>
          <SelectValue placeholder="اختر موضوع الرسالة" />
        </SelectTrigger>
        <SelectContent>
          {CONTACT_SUBJECT_OPTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={messageId} className="text-sm font-semibold text-foreground select-none">
            نص الرسالة
          </label>
          <span dir="ltr" className="text-xs font-semibold tabular-nums text-muted-foreground">
            {message.length} / {MAX_CONTACT_MESSAGE_LENGTH}
          </span>
        </div>
        <Textarea
          id={messageId}
          name="message"
          rows={4}
          maxLength={MAX_CONTACT_MESSAGE_LENGTH}
          placeholder="اكتب استفسارك أو تفاصيل الصنايعي الذي تبحث عنه..."
          value={message}
          disabled={isSubmitting}
          error={fieldErrors.message}
          onChange={(e) => {
            setMessage(e.target.value);
            clearError("message");
          }}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        isLoading={isSubmitting}
        loadingText="جاري الإرسال..."
        className="w-full"
        icon={<Send className="size-4" strokeWidth={2} />}
      >
        إرسال الرسالة
      </Button>
    </form>
  );
}
