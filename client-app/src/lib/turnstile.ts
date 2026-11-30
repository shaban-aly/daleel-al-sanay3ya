import { getTurnstileSiteKey } from "@/lib/constants";

export async function verifyTurnstileToken(token?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!getTurnstileSiteKey()) {
    return { ok: true };
  }

  const cleanToken = token?.trim();
  if (!cleanToken) {
    return { ok: false, error: "يرجى إتمام التحقق الأمني أولاً." };
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    console.error("[turnstile] TURNSTILE_SECRET_KEY is not configured");
    return { ok: false, error: "التحقق الأمني غير مهيأ على الخادم حالياً. يرجى التواصل معنا عبر الهاتف أو واتساب." };
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: secretKey,
        response: cleanToken,
      }).toString(),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return { ok: false, error: "تعذر التحقق الأمني، يرجى إعادة المحاولة." };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data?.success) {
      return { ok: false, error: "تعذر التحقق الأمني، يرجى إعادة المحاولة." };
    }

    return { ok: true };
  } catch (err) {
    console.error("[turnstile] Verification error:", err);
    return { ok: false, error: "تعذر الاتصال بخدمة التحقق الأمني، يرجى إعادة المحاولة." };
  }
}
