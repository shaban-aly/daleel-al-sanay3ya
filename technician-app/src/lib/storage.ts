export const MAX_CLIENT_COMPRESSED_BYTES = 400 * 1024; // < 400KB
export const AVATARS_BUCKET_LIMIT_BYTES = 512000; // 500KB
export const ID_CARDS_BUCKET_LIMIT_BYTES = 512000; // 500KB
export const RECEIPTS_BUCKET_LIMIT_BYTES = 768000; // 750KB

export interface StorageClientLike {
  storage: {
    from: (bucket: string) => {
      createSignedUrl: (
        path: string,
        expiresIn: number
      ) => Promise<{ data: { signedUrl: string } | null; error: unknown }>;
      upload: (
        path: string,
        fileBody: File | Blob | ArrayBuffer | Uint8Array,
        options?: {
          contentType?: string;
          cacheControl?: string;
          upsert?: boolean;
        }
      ) => Promise<{ data: { path: string } | null; error: { message?: string } | null }>;
      remove: (
        paths: string[]
      ) => Promise<{ data: unknown; error: { message?: string } | null }>;
    };
  };
}

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; error: string };

export type CompressionResult =
  | { ok: true; blob: Blob; file: File; width?: number; height?: number }
  | { ok: false; error: string };

export type UploadResult =
  | { ok: true; filePath: string }
  | { ok: false; error: string };

const VALID_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VALID_IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp"];
const HEIC_BRANDS = ["heic", "heix", "hevc", "mif1", "msf1"];
const URI_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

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
 * فحص الهيدر الثنائي (Magic Bytes) لاكتشاف صيغ HEIC/HEIF بدقة
 */
export async function isHeicFile(file: File): Promise<boolean> {
  const fileName = (file.name || "").toLowerCase();
  const fileType = (file.type || "").toLowerCase();

  if (
    fileType === "image/heic" ||
    fileType === "image/heif" ||
    fileName.endsWith(".heic") ||
    fileName.endsWith(".heif")
  ) {
    return true;
  }

  try {
    if (file.size < 16) return false;
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    return hasHeicMagicBytes(bytes);
  } catch {
    return false;
  }
}

export function hasHeicMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const isFtyp =
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70;
  if (!isFtyp) return false;

  const brand = String.fromCharCode(
    bytes[8],
    bytes[9],
    bytes[10],
    bytes[11]
  ).toLowerCase();
  return HEIC_BRANDS.includes(brand);
}

/**
 * فحص Magic Bytes على السيرفر للتأكد من أن الملف JPEG أو PNG أو WebP فعلياً
 */
export function detectImageMimeFromBytes(
  bytes: Uint8Array
): "image/jpeg" | "image/png" | "image/webp" | null {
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

/**
 * التحقق الأولي السريع من صلاحية ملف الصورة وصيغتها المسموحة
 */
export function validateImageFile(file: File): ImageValidationResult {
  if (!file || file.size <= 0) {
    return { ok: false, error: "ملف الصورة فارغ أو غير صالح" };
  }

  const fileName = (file.name || "").toLowerCase();
  const fileType = (file.type || "").toLowerCase();

  if (
    fileType === "image/heic" ||
    fileType === "image/heif" ||
    fileName.endsWith(".heic") ||
    fileName.endsWith(".heif")
  ) {
    return {
      ok: false,
      error:
        "صيغة صور الآيفون (HEIC) غير مدعومة، يرجى اختيار صورة بصيغة JPG أو PNG أو WebP",
    };
  }

  const hasValidExt = VALID_IMAGE_EXTS.some((ext) => fileName.endsWith(ext));
  const hasValidType = VALID_IMAGE_TYPES.includes(fileType);

  if (!hasValidType && !hasValidExt) {
    return {
      ok: false,
      error: "نوع الملف غير مدعوم، يرجى اختيار صورة بصيغة JPG أو PNG أو WebP",
    };
  }

  return { ok: true };
}

/**
 * ضغط الصور في المتصفح لأقل من 400KB بدون Web Worker لمنع التجميد
 */
export async function compressImageForUpload(
  file: File
): Promise<CompressionResult> {
  try {
    if (!file || file.size <= 0) {
      return { ok: false, error: "ملف الصورة فارغ أو غير صالح" };
    }

    if (await isHeicFile(file)) {
      return {
        ok: false,
        error:
          "صيغة صور الآيفون (HEIC) غير مدعومة، يرجى اختيار صورة بصيغة JPG أو PNG أو WebP",
      };
    }

    if (file.size > 15 * 1024 * 1024) {
      return {
        ok: false,
        error: "حجم الصورة كبير جداً (أكبر من 15MB)، يرجى اختيار صورة أصغر",
      };
    }

    const mime = (file.type || "").toLowerCase();
    const isStd =
      mime === "image/jpeg" || mime === "image/png" || mime === "image/webp";
    if (file.size <= MAX_CLIENT_COMPRESSED_BYTES && isStd) {
      return { ok: true, blob: file, file };
    }

    await new Promise((resolve) => setTimeout(resolve, 60));

    const imageCompression = (await import("browser-image-compression")).default;
    const options = {
      maxSizeMB: 0.35,
      maxWidthOrHeight: 1024,
      useWebWorker: false,
      maxIteration: 4,
      initialQuality: 0.78,
      fileType: "image/jpeg",
    };

    let compressedFile: File;
    try {
      compressedFile = await imageCompression(file, options);
    } catch {
      return {
        ok: false,
        error: "تعذر ضغط الصورة في المتصفح، يرجى اختيار صورة أخرى أصغر حجماً",
      };
    }

    if (compressedFile.size > MAX_CLIENT_COMPRESSED_BYTES) {
      return {
        ok: false,
        error: "حجم الصورة كبير جداً حتى بعد الضغط، يرجى اختيار صورة أخرى",
      };
    }

    return { ok: true, blob: compressedFile, file: compressedFile };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء ضغط الصورة";
    return { ok: false, error: errorMsg };
  }
}

/**
 * توليد رابط موقع ومؤقت لقراءة الملفات الحساسة من Private Buckets (id-cards, receipts)
 */
export async function getSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 300,
  client?: StorageClientLike
): Promise<string | null> {
  if (!client) return null;
  const safePath = sanitizeStoragePath(path);
  if (!safePath) return null;
  try {
    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrl(safePath, expiresIn);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * رفع صورة مصدّقة على السيرفر إلى Storage بعد فحص Magic Bytes والحد الأقصى للحجم
 */
export async function uploadValidatedStorageImage(params: {
  client: StorageClientLike;
  bucket: "avatars" | "id-cards" | "receipts";
  path: string;
  file: File;
  maxBytes: number;
  cacheControl?: string;
  upsert?: boolean;
}): Promise<UploadResult> {
  const {
    client,
    bucket,
    path,
    file,
    maxBytes,
    cacheControl,
    upsert = false,
  } = params;

  const safePath = sanitizeStoragePath(path);
  if (!safePath) {
    return { ok: false, error: "مسار التخزين غير صالح" };
  }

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
      error: "صيغة الصورة غير مدعومة، يرجى رفع صورة JPG أو PNG أو WebP",
    };
  }

  const { error } = await client.storage.from(bucket).upload(safePath, buffer, {
    contentType: detectedMime,
    ...(cacheControl ? { cacheControl } : {}),
    upsert,
  });

  if (error) {
    console.error(`[storage] Failed uploading to ${bucket}/${safePath}:`, error);
    return { ok: false, error: "تعذر رفع الصورة حالياً، يرجى المحاولة مرة أخرى" };
  }

  return { ok: true, filePath: safePath };
}

/**
 * حذف ملف غير مرتبط في Storage بأمان (عند التراجع أو استبدال ملف مرفوض/قديم)
 */
export async function deleteUnreferencedStorageObject(
  client: StorageClientLike,
  bucket: "avatars" | "id-cards" | "receipts",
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
