const MAX_TAGS_PER_REQUEST = 30;

/**
 * إرسال طلب إعادة التحقق من الكاش (On-Demand Revalidation) لتطبيق الصنايعية
 * بشكل آمن وغير مانع (Non-blocking) ومحمي بمهلة زمنية وعزل للأخطاء،
 * مع إزالة التكرار وتقسيم الوسوم إلى دفعات بحد أقصى 30 وسماً لكل طلب.
 */
export async function revalidateTechnicianTags(tags: string[]): Promise<void> {
  if (!tags || tags.length === 0) return;

  const uniqueTags = Array.from(
    new Set(tags.map((tag) => tag.trim()).filter(Boolean))
  );
  if (uniqueTags.length === 0) return;

  const secret = process.env.REVALIDATION_SECRET;
  if (!secret) {
    console.warn(
      "[revalidateTechnicianTags] REVALIDATION_SECRET is not configured. Skipping technician cache revalidation."
    );
    return;
  }

  const configuredUrl = process.env.TECHNICIAN_APP_URL?.trim();
  if (process.env.NODE_ENV === "production" && !configuredUrl) {
    console.warn(
      "[revalidateTechnicianTags] TECHNICIAN_APP_URL is not configured in production. Skipping technician cache revalidation."
    );
    return;
  }

  const baseUrl = (configuredUrl || "http://localhost:3002").replace(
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
            `[revalidateTechnicianTags] Revalidation request returned status ${res.status}: ${text}`
          );
        }
      } catch (err: unknown) {
        console.warn(
          "[revalidateTechnicianTags] Failed to trigger technician cache revalidation:",
          err instanceof Error ? err.message : err
        );
      }
    })
  );
}
