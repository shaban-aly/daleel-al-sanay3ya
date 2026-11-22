import { createClient } from "./supabase/server";

/**
 * توليد رابط موقع ومؤقت لقراءة الملفات الحساسة من Private Buckets (id-cards, receipts)
 * الصلاحية الافتراضية: 300 ثانية (5 دقائق)
 */
export async function getSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 300
): Promise<string | null> {
  if (!path) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);

    if (error || !data?.signedUrl) {
      console.error(`Failed to generate signed URL for ${bucket}/${path}:`, error);
      return null;
    }

    return data.signedUrl;
  } catch (err) {
    console.error(`Error in getSignedUrl for ${bucket}/${path}:`, err);
    return null;
  }
}

/**
 * بناء الرابط العام لصور البروفايل (avatars) من المسار النسبي المخزن في قاعدة البيانات
 */
export function buildAvatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/avatars/${path.replace(/^\//, "")}`;
}
