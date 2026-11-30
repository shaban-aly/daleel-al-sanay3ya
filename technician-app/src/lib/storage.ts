import { hasHeicMagicBytes } from "./image-compression";

export const AVATARS_BUCKET_LIMIT_BYTES = 512000; // 500KB
export const ID_CARDS_BUCKET_LIMIT_BYTES = 512000; // 500KB
export const RECEIPTS_BUCKET_LIMIT_BYTES = 768000; // 750KB

export type SupportedStorageBucket = "avatars" | "id-cards" | "receipts";
export type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp";

export interface StorageErrorLike {
  message?: string;
  statusCode?: string | number;
  status?: number;
}

export interface StorageClientLike {
  storage: {
    from: (bucket: string) => {
      upload: (
        path: string,
        fileBody: File | Blob | ArrayBuffer | Uint8Array,
        options?: {
          contentType?: string;
          cacheControl?: string;
          upsert?: boolean;
        }
      ) => Promise<{
        data: { path: string } | null;
        error: StorageErrorLike | null;
      }>;
      remove: (
        paths: string[]
      ) => Promise<{ data: unknown; error: StorageErrorLike | null }>;
    };
  };
}

export type UploadResult =
  | { ok: true; filePath: string }
  | { ok: false; error: string };

const URI_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

const MIME_TO_EXT: Record<SupportedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * التحقق من سلامة المسار النسبي داخل التخزين ومنع اختراق المسارات
 */
export function sanitizeStoragePath(
  path: string | null | undefined,
  expectedPrefix?: string
): string | null {
  if (typeof path !== "string") return null;

  const trimmed = path.trim();
  if (!trimmed) return null;

  if (
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0") ||
    trimmed.startsWith("/") ||
    URI_SCHEME_REGEX.test(trimmed)
  ) {
    return null;
  }

  if (expectedPrefix && !trimmed.startsWith(expectedPrefix)) {
    return null;
  }

  return trimmed;
}

/**
 * فحص Magic Bytes على السيرفر للتأكد من أن الملف JPEG أو PNG أو WebP فعلياً
 */
export function detectImageMimeFromBytes(
  bytes: Uint8Array
): SupportedImageMime | null {
  if (bytes.length < 12 || hasHeicMagicBytes(bytes)) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

async function readAndValidateStorageImage(
  file: File,
  maxBytes: number
): Promise<
  | { ok: true; buffer: Uint8Array; detectedMime: SupportedImageMime }
  | { ok: false; error: string }
> {
  if (!file || file.size <= 0) {
    return { ok: false, error: "ملف الصورة فارغ أو غير صالح" };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      error: "حجم الصورة يتجاوز الحد المسموح به، يرجى ضغط الصورة قبل الرفع",
    };
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(buffer);
  if (!detectedMime) {
    return {
      ok: false,
      error: "صيغة الصورة غير مدعومة (أو HEIC). يرجى اختيار صورة JPG أو PNG أو WebP",
    };
  }

  return { ok: true, buffer, detectedMime };
}

/**
 * استخراج ملف مرفوع من FormData مع دعم كائنات Blob المجردة في متصفحات الموبايل
 */
export function extractUploadedFile(
  formData: FormData,
  key: string
): File | null {
  const entry = formData.get(key);
  if (!(entry instanceof Blob) || entry.size <= 0) {
    return null;
  }
  if (entry instanceof File) {
    return entry;
  }
  const blob: Blob = entry;
  const ext =
    blob.type === "image/png"
      ? "png"
      : blob.type === "image/webp"
        ? "webp"
        : "jpg";
  return new File([blob], `${key}.${ext}`, {
    type: blob.type || "image/jpeg",
    lastModified: Date.now(),
  });
}

function formatStorageUploadError(error: StorageErrorLike): string {
  const status = Number(error.statusCode ?? error.status ?? 0);
  const msg = (error.message ?? "").toLowerCase();

  if (
    status === 413 ||
    msg.includes("payload too large") ||
    msg.includes("maximum allowed size") ||
    msg.includes("too large") ||
    msg.includes("exceeded")
  ) {
    return "حجم الصورة يتجاوز الحد المسموح به في الخادم، يرجى اختيار صورة أصغر أو ضغطها.";
  }

  if (
    status === 401 ||
    msg.includes("jwt") ||
    msg.includes("expired") ||
    msg.includes("unauthorized") ||
    msg.includes("not authenticated")
  ) {
    return "انتهت صلاحية جلسة الدخول، يرجى تحديث الصفحة أو تسجيل الدخول مرة أخرى.";
  }

  if (
    status === 403 ||
    msg.includes("row-level security") ||
    msg.includes("permission") ||
    msg.includes("forbidden") ||
    msg.includes("policy")
  ) {
    return "لا توجد صلاحية لرفع الصورة في هذا المسار، يرجى تحديث الصفحة والمحاولة مجدداً.";
  }

  if (
    status === 408 ||
    status === 504 ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("network") ||
    msg.includes("fetch failed") ||
    msg.includes("failed to fetch")
  ) {
    return "انتهت مهلة الاتصال بالخادم أثناء رفع الصورة، يرجى التحقق من الإنترنت والمحاولة مرة أخرى.";
  }

  return "تعذر رفع الصورة حالياً، يرجى المحاولة مرة أخرى.";
}

async function uploadValidatedBuffer(params: {
  client: StorageClientLike;
  bucket: SupportedStorageBucket;
  path: string;
  buffer: Uint8Array;
  contentType: SupportedImageMime;
  cacheControl?: string;
  upsert?: boolean;
  expectedPrefix?: string;
}): Promise<UploadResult> {
  const {
    client,
    bucket,
    path,
    buffer,
    contentType,
    cacheControl,
    upsert = false,
    expectedPrefix,
  } = params;

  const safePath = sanitizeStoragePath(path, expectedPrefix);
  if (!safePath) {
    return { ok: false, error: "مسار التخزين غير صالح" };
  }

  const { error } = await client.storage.from(bucket).upload(safePath, buffer, {
    contentType,
    ...(cacheControl ? { cacheControl } : {}),
    upsert,
  });

  if (error) {
    console.error(`[storage] Failed uploading to ${bucket}/${safePath}:`, error);
    return { ok: false, error: formatStorageUploadError(error) };
  }

  return { ok: true, filePath: safePath };
}

/**
 * رفع صورة مصدّقة على السيرفر إلى Storage بمسار صريح
 */
export async function uploadValidatedStorageImage(params: {
  client: StorageClientLike;
  bucket: SupportedStorageBucket;
  path: string;
  file: File;
  maxBytes: number;
  cacheControl?: string;
  upsert?: boolean;
  expectedPrefix?: string;
}): Promise<UploadResult> {
  const validated = await readAndValidateStorageImage(params.file, params.maxBytes);
  if (!validated.ok) return validated;

  return uploadValidatedBuffer({
    client: params.client,
    bucket: params.bucket,
    path: params.path,
    buffer: validated.buffer,
    contentType: validated.detectedMime,
    cacheControl: params.cacheControl,
    upsert: params.upsert,
    expectedPrefix: params.expectedPrefix,
  });
}

/**
 * التحقق من الصورة مرة واحدة وتوليد اسم ملف عشوائي ببادئة اختيارية ثم رفعها إلى Storage
 */
export async function uploadGeneratedImageWithPrefix(params: {
  client: StorageClientLike;
  bucket: SupportedStorageBucket;
  userId: string;
  filePrefix?: string;
  file: File;
  maxBytes: number;
  cacheControl?: string;
}): Promise<UploadResult> {
  const validated = await readAndValidateStorageImage(params.file, params.maxBytes);
  if (!validated.ok) return validated;

  const ext = MIME_TO_EXT[validated.detectedMime];
  const prefixSegment = params.filePrefix ? `${params.filePrefix}-` : "";
  const uploadPath = `${params.userId}/${prefixSegment}${crypto.randomUUID()}.${ext}`;

  return uploadValidatedBuffer({
    client: params.client,
    bucket: params.bucket,
    path: uploadPath,
    buffer: validated.buffer,
    contentType: validated.detectedMime,
    cacheControl: params.cacheControl,
    expectedPrefix: `${params.userId}/`,
  });
}

/**
 * حذف ملف غير مرتبط في Storage بأمان (عند التراجع أو استبدال ملف مرفوض/قديم)
 */
export async function deleteUnreferencedStorageObject(
  client: StorageClientLike,
  bucket: SupportedStorageBucket,
  path: string | null | undefined,
  expectedPrefix?: string
): Promise<boolean> {
  const safePath = sanitizeStoragePath(path, expectedPrefix);
  if (!safePath) return false;

  try {
    const { error } = await client.storage.from(bucket).remove([safePath]);
    if (error) {
      console.warn(`[storage] Failed removing ${bucket}/${safePath}:`, error.message);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * بناء الرابط العام لصور البروفايل (avatars) من المسار النسبي المخزن
 */
export function buildAvatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/avatars/${path.replace(/^\//, "")}`;
}
