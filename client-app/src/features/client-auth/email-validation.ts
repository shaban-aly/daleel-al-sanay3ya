import { resolve4, resolveMx } from "node:dns/promises";

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DNS_TIMEOUT_MS = 2500;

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

const INVALID_DOMAIN_REASON =
  "نطاق البريد الإلكتروني غير صالح ولا يستقبل رسائل. يرجى استخدام بريد إلكتروني حقيقي.";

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

function isHardDnsMissingError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  return code === "ENOTFOUND" || code === "ENODATA" || code === "ENOMX";
}

function isNoDataError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  return code === "ENODATA" || code === "ENOMX";
}

async function checkDomainDns(domain: string): Promise<EmailDomainValidationResult> {
  try {
    const mxRecords = await resolveMx(domain);
    const hasValidMx = mxRecords.some(
      (record) => Boolean(record.exchange && record.exchange !== ".")
    );
    if (hasValidMx) {
      return { valid: true };
    }
  } catch (mxError) {
    const code = (mxError as NodeJS.ErrnoException | null)?.code;
    if (code === "ENOTFOUND") {
      return { valid: false, reason: INVALID_DOMAIN_REASON };
    }
    if (!isNoDataError(mxError)) {
      // خطأ شبكة مؤقت مثل ETIMEOUT أو SERVFAIL — لا نعطل التسجيل بسببه
      return { valid: true };
    }
  }

  // Fallback إلى resolve4 فقط عند ENODATA أو غياب سجل MX
  try {
    const addresses = await resolve4(domain);
    if (addresses.length > 0) {
      return { valid: true };
    }
    return { valid: false, reason: INVALID_DOMAIN_REASON };
  } catch (aError) {
    if (isHardDnsMissingError(aError)) {
      return { valid: false, reason: INVALID_DOMAIN_REASON };
    }
    return { valid: true };
  }
}

/**
 * التحقق من صيغة البريد الإلكتروني ومنع النطاقات المؤقتة/الوهمية وفحص سجلات DNS على السيرفر.
 */
export async function validateClientEmailDomain(
  email: string
): Promise<EmailDomainValidationResult> {
  const normalized = email.trim().toLowerCase();

  if (!EMAIL_FORMAT_REGEX.test(normalized)) {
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

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<EmailDomainValidationResult>((resolve) => {
    timeoutId = setTimeout(() => {
      resolve({ valid: true });
    }, DNS_TIMEOUT_MS);
  });

  try {
    return await Promise.race([checkDomainDns(domain), timeoutPromise]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}
