export const MAX_CLIENT_COMPRESSED_BYTES = 400 * 1024; // < 400KB
const DEFAULT_MAX_WIDTH_OR_HEIGHT = 1280;
const DEFAULT_INITIAL_QUALITY = 0.78;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

export interface CompressionOptions {
  maxBytes?: number;
  maxWidthOrHeight?: number;
  initialQuality?: number;
}

export type CompressionResult =
  | { ok: true; blob: Blob; file: File; width?: number; height?: number }
  | { ok: false; error: string };

type SupportedClientImageMime = "image/jpeg" | "image/png" | "image/webp";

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

function buildSafeJpegFileName(originalName: string | undefined): string {
  const base = (originalName || "image").replace(/\.[^.]+$/, "").trim() || "image";
  return `${base}.jpg`;
}

function ensureRealFile(
  blobOrFile: Blob,
  fileName: string,
  fallbackType = "image/jpeg"
): File {
  const mime =
    blobOrFile.type && blobOrFile.type.toLowerCase() !== "image/jpg"
      ? blobOrFile.type
      : fallbackType;

  if (blobOrFile instanceof File && blobOrFile.name && blobOrFile.type === mime) {
    return blobOrFile;
  }

  return new File([blobOrFile], fileName, {
    type: mime,
    lastModified: Date.now(),
  });
}

async function resolveSupportedImageMime(
  file: File
): Promise<SupportedClientImageMime | null> {
  const rawMime = (file.type || "").toLowerCase().trim();
  if (rawMime === "image/jpeg" || rawMime === "image/jpg") return "image/jpeg";
  if (rawMime === "image/png") return "image/png";
  if (rawMime === "image/webp") return "image/webp";

  try {
    if (file.size >= 12) {
      const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return "image/jpeg";
      }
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
    }
  } catch {
    // Fallback to extension check below when slice/arrayBuffer fails
  }

  const fileName = (file.name || "").toLowerCase();
  if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) return "image/jpeg";
  if (fileName.endsWith(".png")) return "image/png";
  if (fileName.endsWith(".webp")) return "image/webp";

  return null;
}

async function runBrowserImageCompression(
  imageCompression: (typeof import("browser-image-compression"))["default"],
  inputFile: File,
  config: {
    maxSizeMB: number;
    maxWidthOrHeight: number;
    maxIteration: number;
    initialQuality: number;
    fileType: string;
  }
): Promise<Blob> {
  try {
    return await imageCompression(inputFile, { ...config, useWebWorker: true });
  } catch {
    return await imageCompression(inputFile, { ...config, useWebWorker: false });
  }
}

/**
 * ضغط الصور في المتصفح مع دعم Web Worker والرجوع التلقائي للمسار الرئيسي عند التعذر
 */
export async function compressImageForUpload(
  file: File,
  options?: CompressionOptions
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

    if (file.size > MAX_INPUT_BYTES) {
      return {
        ok: false,
        error: "حجم الصورة كبير جداً (أكبر من 15MB)، يرجى اختيار صورة أصغر",
      };
    }

    const targetMaxBytes =
      options?.maxBytes && options.maxBytes > 0
        ? options.maxBytes
        : MAX_CLIENT_COMPRESSED_BYTES;
    const targetMaxWidthOrHeight =
      options?.maxWidthOrHeight && options.maxWidthOrHeight > 0
        ? options.maxWidthOrHeight
        : DEFAULT_MAX_WIDTH_OR_HEIGHT;
    const targetInitialQuality =
      options?.initialQuality ?? DEFAULT_INITIAL_QUALITY;

    const resolvedMime = await resolveSupportedImageMime(file);
    if (file.size <= targetMaxBytes && resolvedMime) {
      const decodable = await verifyBrowserImageDecodable(file);
      if (!decodable) {
        return {
          ok: false,
          error: "ملف الصورة تالف أو غير صالح، يرجى اختيار صورة أخرى",
        };
      }
      const normalizedFile = ensureRealFile(
        file,
        file.name || `image.${resolvedMime === "image/png" ? "png" : resolvedMime === "image/webp" ? "webp" : "jpg"}`,
        resolvedMime
      );
      return { ok: true, blob: normalizedFile, file: normalizedFile };
    }

    await new Promise((resolve) => setTimeout(resolve, 60));

    const imageCompression = (await import("browser-image-compression")).default;
    const safeJpegName = buildSafeJpegFileName(file.name);
    const inputForCompression = ensureRealFile(
      file,
      file.name || safeJpegName,
      resolvedMime ?? "image/jpeg"
    );

    const primaryMaxSizeMB = Math.max(
      0.05,
      Number(((targetMaxBytes * 0.9) / (1024 * 1024)).toFixed(3))
    );

    let compressedBlob: Blob;
    try {
      compressedBlob = await runBrowserImageCompression(
        imageCompression,
        inputForCompression,
        {
          maxSizeMB: primaryMaxSizeMB,
          maxWidthOrHeight: targetMaxWidthOrHeight,
          maxIteration: 10,
          initialQuality: targetInitialQuality,
          fileType: "image/jpeg",
        }
      );
    } catch {
      return {
        ok: false,
        error: "تعذر ضغط الصورة في المتصفح، يرجى اختيار صورة أخرى أصغر حجماً",
      };
    }

    if (compressedBlob.size > targetMaxBytes) {
      const fallbackMaxSizeMB = Math.max(
        0.05,
        Number(((targetMaxBytes * 0.85) / (1024 * 1024)).toFixed(3))
      );
      try {
        compressedBlob = await runBrowserImageCompression(
          imageCompression,
          inputForCompression,
          {
            maxSizeMB: fallbackMaxSizeMB,
            maxWidthOrHeight: Math.min(targetMaxWidthOrHeight, 900),
            maxIteration: 10,
            initialQuality: 0.6,
            fileType: "image/jpeg",
          }
        );
      } catch {
        return {
          ok: false,
          error: "تعذر ضغط الصورة في المتصفح، يرجى اختيار صورة أخرى أصغر حجماً",
        };
      }
    }

    if (compressedBlob.size > targetMaxBytes) {
      return {
        ok: false,
        error: "حجم الصورة كبير جداً حتى بعد الضغط، يرجى اختيار صورة أخرى",
      };
    }

    const compressedFile = ensureRealFile(
      compressedBlob,
      safeJpegName,
      "image/jpeg"
    );
    return { ok: true, blob: compressedFile, file: compressedFile };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء ضغط الصورة";
    return { ok: false, error: errorMsg };
  }
}
