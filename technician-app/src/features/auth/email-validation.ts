import { resolveMx } from "node:dns/promises";

export const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;
const MX_LOOKUP_TIMEOUT_MS = 2500;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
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
 * التحقق من صيغة البريد الإلكتروني ومنع النطاقات المؤقتة أو الوهمية
 */
export function validateTechEmailDomain(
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

  const suggestedDomain = COMMON_DOMAIN_TYPOS[domain];
  if (suggestedDomain) {
    return {
      valid: false,
      reason: `هل تقصد ${suggestedDomain}؟ يرجى التأكد من كتابة نطاق البريد الإلكتروني بشكل صحيح.`,
    };
  }

  return { valid: true };
}

/**
 * التحقق من وجود سجلات MX لنطاق البريد الإلكتروني مع مهلة 2500ms
 * (Fail-open عند انتهاء المهلة أو أخطاء الشبكة العابرة، وFail-closed عند غياب النطاق أو سجلات MX)
 */
export async function validateTechEmailMx(
  email: string
): Promise<EmailDomainValidationResult> {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf("@");
  const domain = atIndex >= 0 ? normalized.slice(atIndex + 1) : "";

  if (!domain) {
    return { valid: false, reason: "يرجى إدخال بريد إلكتروني صحيح." };
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    const records = await Promise.race([
      resolveMx(domain),
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), MX_LOOKUP_TIMEOUT_MS);
      }),
    ]);

    if (records === null) {
      return { valid: true };
    }

    if (!Array.isArray(records) || records.length === 0) {
      return {
        valid: false,
        reason:
          "نطاق البريد الإلكتروني غير قادر على استقبال رسائل. يرجى استخدام بريد إلكتروني حقيقي.",
      };
    }

    return { valid: true };
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return {
        valid: false,
        reason:
          "نطاق البريد الإلكتروني غير موجود أو لا يستقبل رسائل. يرجى التحقق من البريد.",
      };
    }
    return { valid: true };
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}
