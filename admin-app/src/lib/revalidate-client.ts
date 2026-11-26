const MAX_TAGS_PER_REQUEST = 30;

/**
 * إرسال طلب إعادة التحقق من الكاش (On-Demand Revalidation) لتطبيق العميل
 * بشكل آمن وغير مانع (Non-blocking) ومحمي بمهلة زمنية وعزل للأخطاء،
 * مع إزالة التكرار وتقسيم الوسوم إلى دفعات بحد أقصى 30 وسماً لكل طلب.
 */
export async function revalidateClientTags(tags: string[]): Promise<void> {
  if (!tags || tags.length === 0) return;

  const uniqueTags = Array.from(
    new Set(tags.map((tag) => tag.trim()).filter(Boolean))
  );
  if (uniqueTags.length === 0) return;

  const secret = process.env.REVALIDATION_SECRET;
  if (!secret) {
    console.warn(
      "[revalidateClientTags] REVALIDATION_SECRET is not configured. Skipping client cache revalidation."
    );
    return;
  }

  const configuredUrl = process.env.CLIENT_APP_URL?.trim();
  if (process.env.NODE_ENV === "production" && !configuredUrl) {
    console.warn(
      "[revalidateClientTags] CLIENT_APP_URL is not configured in production. Skipping client cache revalidation."
    );
    return;
  }

  const baseUrl = (configuredUrl || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  const endpoint = `${baseUrl}/api/revalidate`;

  const batches: string[][] = [];
  for (let i = 0; i < uniqueTags.length; i += MAX_TAGS_PER_REQUEST) {
    batches.push(uniqueTags.slice(i, i + MAX_TAGS_PER_REQUEST));
  }

  await Promise.all(
    batches.map(async (batch) => {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-revalidate-secret": secret,
          },
          body: JSON.stringify({ tags: batch }),
          signal: AbortSignal.timeout(3000),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.warn(
            `[revalidateClientTags] Revalidation request returned status ${res.status}: ${text}`
          );
        }
      } catch (err: unknown) {
        // عزل الخطأ بشكل غير مانع (Non-blocking) حتى لا تتعطل أي عملية للأدمن في حال انقطاع الشبكة أو حدوث مهلة زمنية
        console.warn(
          "[revalidateClientTags] Failed to trigger client cache revalidation:",
          err instanceof Error ? err.message : err
        );
      }
    })
  );
}
