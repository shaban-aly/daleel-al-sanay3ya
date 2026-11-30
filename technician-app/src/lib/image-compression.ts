export const MAX_CLIENT_COMPRESSED_BYTES = 400 * 1024; // < 400KB

export type CompressionResult =
  | { ok: true; blob: Blob; file: File; width?: number; height?: number }
  | { ok: false; error: string };

const HEIC_BRANDS = ["heic", "heix", "hevc", "mif1", "msf1"];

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

export async function verifyBrowserImageDecodable(file: File): Promise<boolean> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      return true;
    } catch {
      return false;
    }
  }

  if (
    typeof Image !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  ) {
    const objectUrl = URL.createObjectURL(file);
    try {
      return await new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = objectUrl;
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return true;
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
      const decodable = await verifyBrowserImageDecodable(file);
      if (!decodable) {
        return {
          ok: false,
          error: "ملف الصورة تالف أو غير صالح، يرجى اختيار صورة أخرى",
        };
      }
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
