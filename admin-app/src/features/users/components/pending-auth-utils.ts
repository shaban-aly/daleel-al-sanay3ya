import type {
  PendingAuthAccount,
  PendingAuthPortalIntent,
} from "../types";

export const PORTAL_INTENT_META: Record<
  PendingAuthPortalIntent,
  { label: string; badgeClass: string }
> = {
  technician: {
    label: "صنايعي",
    badgeClass: "bg-accent/15 text-accent border border-accent/30",
  },
  client: {
    label: "عميل",
    badgeClass: "bg-action/15 text-foreground border border-action/30",
  },
  unknown: {
    label: "غير مصنف (Google)",
    badgeClass: "bg-elevated text-muted-foreground border border-border-strong",
  },
};

export function getPendingAuthStatusLabel(account: PendingAuthAccount): string {
  if (!account.email_confirmed) {
    return "لم يؤكد البريد";
  }
  if (account.portal_intent === "technician") {
    return "لم يكمل بيانات الصنايعي";
  }
  if (account.auth_provider === "google") {
    return "حساب Google — لم يُنشأ ملفه";
  }
  return "مؤكد — لم يُنشأ ملفه";
}

export function buildPendingAuthReminderContent(account: PendingAuthAccount): {
  subject: string;
  body: string;
} {
  const displayName = account.full_name?.trim() || "أهلاً بك";

  if (account.portal_intent === "technician") {
    if (!account.email_confirmed) {
      return {
        subject: "استكمال تفعيل حسابك في بوابة الصنايعية — دليل الصنايعية",
        body: [
          `مرحباً ${displayName}،`,
          "",
          "شكراً لتسجيلك في بوابة الصنايعية بدليل الصنايعية.",
          "لاحظنا أن حسابك ما زال بانتظار تأكيد البريد الإلكتروني لإكمال بياناتك ورفع صورة البطاقة.",
          "يمكنك الدخول إلى بوابة الصنايعية وطلب إعادة إرسال رابط التأكيد أو التواصل معنا إذا واجهت أي مشكلة.",
          "",
          "مع تحيات فريق دليل الصنايعية",
        ].join("\n"),
      };
    }

    return {
      subject: "أكمل ملفك الشخصي لتفعيل ظهورك في دليل الصنايعية",
      body: [
        `مرحباً ${displayName}،`,
        "",
        "تم تأكيد بريدك الإلكتروني بنجاح في بوابة الصنايعية، ويتبقى فقط إكمال بيانات المهنة والمنطقة ورفع صورة البطاقة ليتم مراجعة حسابك.",
        "سجّل الدخول إلى حسابك لاستكمال الخطوة الأخيرة.",
        "",
        "مع تحيات فريق دليل الصنايعية",
      ].join("\n"),
    };
  }

  if (account.portal_intent === "client") {
    if (!account.email_confirmed) {
      return {
        subject: "تأكيد بريدك الإلكتروني لتفعيل حسابك في دليل الصنايعية",
        body: [
          `مرحباً ${displayName}،`,
          "",
          "شكراً لتسجيلك في دليل الصنايعية.",
          "يرجى تأكيد بريدك الإلكتروني لتفعيل حسابك والاستفادة من إضافة التقييمات ومتابعة طلباتك.",
          "",
          "مع تحيات فريق دليل الصنايعية",
        ].join("\n"),
      };
    }

    return {
      subject: "تفعيل حسابك في دليل الصنايعية",
      body: [
        `مرحباً ${displayName}،`,
        "",
        "تم تفعيل بريدك الإلكتروني، يمكنك تسجيل الدخول الآن في دليل الصنايعية لتفعيل حسابك وإضافة التقييمات.",
        "",
        "مع تحيات فريق دليل الصنايعية",
      ].join("\n"),
    };
  }

  if (!account.email_confirmed) {
    return {
      subject: "استكمال تفعيل حسابك في دليل الصنايعية",
      body: [
        `مرحباً ${displayName}،`,
        "",
        "لاحظنا بدء تسجيل حسابك في دليل الصنايعية دون تأكيد البريد الإلكتروني حتى الآن.",
        "يرجى تأكيد البريد الإلكتروني ثم إكمال بيانات حسابك، أو التواصل معنا للمساعدة.",
        "",
        "مع تحيات فريق دليل الصنايعية",
      ].join("\n"),
    };
  }

  return {
    subject: "متابعة تفعيل حسابك في دليل الصنايعية",
    body: [
      `مرحباً ${displayName}،`,
      "",
      "لاحظنا تسجيل دخولك في دليل الصنايعية دون استكمال إنشاء ملفك بعد. يمكنك تسجيل الدخول مجدداً للمتابعة كصنايعي أو كعميل.",
      "",
      "مع تحيات فريق دليل الصنايعية",
    ].join("\n"),
  };
}

export function buildPendingAuthMailto(account: PendingAuthAccount): string {
  const { subject, body } = buildPendingAuthReminderContent(account);
  return `mailto:${encodeURIComponent(account.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
