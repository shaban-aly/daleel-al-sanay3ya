/**
 * إرسال طلب إعادة التحقق من الكاش (On-Demand Revalidation) لتطبيق العميل
 * بشكل آمن وغير مانع (Non-blocking) ومحمي بمهلة زمنية وعزل للأخطاء
 */
export async function revalidateClientTags(tags: string[]): Promise<void> {
  if (!tags || tags.length === 0) return;

  try {
    const clientUrl = process.env.CLIENT_APP_URL || "http://localhost:3000";
    const secret =
      process.env.REVALIDATION_SECRET || "daleel-revalidate-secret-2026";

    const res = await fetch(`${clientUrl.replace(/\/$/, "")}/api/revalidate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": secret,
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.warn(
        `[revalidateClientTags] Revalidation request returned status ${res.status}: ${text}`
      );
    }
  } catch (err: unknown) {
    // عزل الخطأ حتى لا تتعطل أي عملية للأدمن في حال انقطاع الشبكة
    console.warn(
      "[revalidateClientTags] Failed to trigger client cache revalidation:",
      err instanceof Error ? err.message : err
    );
  }
}
