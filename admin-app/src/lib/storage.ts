import { uploadAdminAvatarAction } from "@/features/technicians/management-actions";

export interface StorageClientLike {
  storage: {
    from: (bucket: string) => {
      createSignedUrl: (
        path: string,
        expiresIn: number
      ) => Promise<{ data: { signedUrl: string } | null; error: unknown }>;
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

/**
 * فحص الهيدر الثنائي (Magic Bytes) لاكتشاف صيغ HEIC/HEIF بدقة فائقة وبدون تجميد
 */
async function isHeicFile(file: File): Promise<boolean> {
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
    // bytes 4-7: "ftyp" (0x66, 0x74, 0x79, 0x70)
    const isFtyp =
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70;
    if (!isFtyp) return false;

    // bytes 8-11: major brand
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    return HEIC_BRANDS.includes(brand);
  } catch {
    return false;
  }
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
      error: "صيغة صور الآيفون (HEIC) غير مدعومة، يرجى اختيار صورة بصيغة JPG أو PNG أو WebP",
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
 * ضغط الصور بطريقة خفيفة ومباشرة بدون Web Worker لمنع التجميد والتعليق
 */
export async function compressImageForUpload(file: File): Promise<CompressionResult> {
  try {
    // 1. فحص الحجم والصلاحية
    if (!file || file.size <= 0) {
      return { ok: false, error: "ملف الصورة فارغ أو غير صالح" };
    }

    // 2. فحص فوري لصيغة HEIC خلال 1ms
    if (await isHeicFile(file)) {
      return {
        ok: false,
        error: "صيغة صور الآيفون (HEIC) غير مدعومة، يرجى اختيار صورة بصيغة JPG أو PNG أو WebP",
      };
    }

    // 3. سقف الأمان الأقصى للحجم
    if (file.size > 15 * 1024 * 1024) {
      return {
        ok: false,
        error: "حجم الصورة كبير جداً (أكبر من 15MB)، يرجى اختيار صورة أصغر",
      };
    }

    // 4. تمرير مباشر للصور المضغوطة مسبقاً وبحجم خفيف
    const mime = (file.type || "").toLowerCase();
    const isStd = mime === "image/jpeg" || mime === "image/png" || mime === "image/webp";
    if (file.size <= 400 * 1024 && isStd) {
      return { ok: true, blob: file, file };
    }

    // 5. منح المتصفح 60ms لعرض مؤشر التحميل دون تجمد الواجهة
    await new Promise((resolve) => setTimeout(resolve, 60));

    // 6. ضغط خفيف وسريع بدون Web Worker لمنع تجميد المساعد في Next.js 16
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

    // 7. فحص الحجم النهائي بعد الضغط
    if (compressedFile.size > 500 * 1024) {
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
 * دالة مساعدة متوافقة خلفياً
 */
export async function compressImage(file: File): Promise<CompressionResult> {
  return compressImageForUpload(file);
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
  if (!path || !client) return null;
  try {
    const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresIn);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * بناء الرابط العام لصور البروفايل (avatars) من المسار النسبي المخزن
 * ملاحظة: تُرفع الصور بهيدر cacheControl: "31536000" (سنة واحدة كاش غير قابل للتغيير على Supabase CDN).
 * يتم كسر الكاش تلقائياً عند تغيير الصورة عبر توليد مسار فريد وجديد للملف (UUID جديد).
 */
export function buildAvatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/avatars/${path.replace(/^\//, "")}`;
}

/**
 * رفع الصورة الشخصية للصنايعي المدار إدارياً عبر Server Action بصلاحية الأدمن الكاملة
 * لتجنب مشاكل CORS وفشل الاتصال على المتصفحات وأجهزة الموبايل
 */
export async function uploadAdminAvatar(file: File): Promise<UploadResult> {
  try {
    const compRes = await compressImageForUpload(file);
    if (!compRes.ok) {
      return { ok: false, error: compRes.error };
    }

    const formData = new FormData();
    formData.append("file", compRes.file);

    const res = await uploadAdminAvatarAction(formData);
    if (!res.success) {
      return { ok: false, error: res.error || "فشل رفع الصورة" };
    }

    return { ok: true, filePath: res.filePath! };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء رفع الصورة الشخصية";
    return { ok: false, error: errorMsg };
  }
}
