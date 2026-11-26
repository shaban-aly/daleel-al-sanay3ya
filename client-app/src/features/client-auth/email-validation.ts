export const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL_LENGTH = 254;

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

  return { valid: true };
}
