import { resolveMx } from "node:dns/promises";

export const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;
const MX_LOOKUP_TIMEOUT_MS = 2500;

const DOMAIN_TYPO_SUGGESTIONS: Record<string, string> = {
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "iclod.com": "icloud.com",
};

const DISPOSABLE_OR_FAKE_DOMAINS = new Set<string>([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "trashmail.com",
  "trashmail.net",
  "sharklasers.com",
  "dispostable.com",
  "getnada.com",
  "mohmal.com",
  "fakeinbox.com",
  "throwawaymail.com",
  "maildrop.cc",
  "example.com",
  "example.org",
  "test.com",
]);

export interface EmailDomainValidationResult {
  valid: boolean;
  reason?: string;
}

function isDisposableOrFakeDomain(domain: string): boolean {
  if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
    return true;
  }
  for (const blocked of DISPOSABLE_OR_FAKE_DOMAINS) {
    if (domain.endsWith(`.${blocked}`)) {
      return true;
    }
  }
  return false;
}

/**
 * التحقق المتزامن من صيغة البريد الإلكتروني (بحد أقصى 254 حرفاً) ومنع النطاقات المؤقتة أو الوهمية.
 */
export function validateClientEmailDomain(
  email: string
): EmailDomainValidationResult {
  const normalized = email.trim().toLowerCase();

  if (
    normalized.length === 0 ||
    normalized.length > MAX_EMAIL_LENGTH ||
    !EMAIL_FORMAT_REGEX.test(normalized)
  ) {
    return { valid: false, reason: "يرجى إدخال بريد إلكتروني صحيح." };
  }

  const atIndex = normalized.lastIndexOf("@");
  const domain = normalized.slice(atIndex + 1);

  if (!domain || isDisposableOrFakeDomain(domain)) {
    return {
      valid: false,
      reason:
        "لا يُسمح باستخدام نطاقات البريد المؤقتة أو الوهمية. يرجى استخدام بريد إلكتروني حقيقي.",
    };
  }

  const typoSuggestion = DOMAIN_TYPO_SUGGESTIONS[domain];
  if (typoSuggestion) {
    return {
      valid: false,
      reason: `هل تقصد ${typoSuggestion}؟ يرجى التأكد من كتابة نطاق البريد الإلكتروني بشكل صحيح.`,
    };
  }

  return { valid: true };
}

/**
 * التحقق غير المتزامن من وجود سجلات MX لنطاق البريد الإلكتروني مع مهلة 2500 مللي ثانية:
 * - يرفض عند ENOTFOUND / ENODATA أو قائمة MX فارغة (Fail-Closed).
 * - يسمح بالمرور عند انتهاء المهلة أو أخطاء الشبكة المؤقتة (Fail-Open).
 */
export async function validateClientEmailMx(
  email: string
): Promise<EmailDomainValidationResult> {
  const domainCheck = validateClientEmailDomain(email);
  if (!domainCheck.valid) {
    return domainCheck;
  }

  const normalized = email.trim().toLowerCase();
  const domain = normalized.slice(normalized.lastIndexOf("@") + 1);
  let timerId: ReturnType<typeof setTimeout> | undefined;

  try {
    const mxPromise = resolveMx(domain);
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error("MX_LOOKUP_TIMEOUT"));
      }, MX_LOOKUP_TIMEOUT_MS);
    });

    const records = await Promise.race([mxPromise, timeoutPromise]);
    if (!Array.isArray(records) || records.length === 0) {
      return {
        valid: false,
        reason:
          "نطاق البريد الإلكتروني لا يقبل رسائل واردة (لا توجد سجلات MX). يرجى استخدام بريد إلكتروني صحيح.",
      };
    }

    return { valid: true };
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return {
        valid: false,
        reason:
          "نطاق البريد الإلكتروني غير موجود أو لا يقبل رسائل واردة. يرجى التأكد من صحة البريد.",
      };
    }
    return { valid: true };
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
