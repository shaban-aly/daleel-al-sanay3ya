/**
 * بناء الرابط العام لصور البروفايل (avatars) من المسار النسبي المخزن في Supabase Storage
 */
export function buildAvatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/avatars/${path.replace(/^\//, "")}`;
}
