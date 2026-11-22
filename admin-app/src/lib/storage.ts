import { createClient as createBrowserClient } from "./supabase/client";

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

/**
 * توليد رابط موقع ومؤقت لقراءة الملفات الحساسة من Private Buckets (id-cards, receipts)
 * الصلاحية الافتراضية: 300 ثانية (5 دقائق)
 * يقبل عميل Supabase اختيارياً (مثل Server Client في Actions/Queries)
 */
export async function getSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 300,
  client?: StorageClientLike
): Promise<string | null> {
  if (!path) return null;

  try {
    const supabase = client || createBrowserClient();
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

/**
 * ضغط الصور عبر Canvas محلياً في المتصفح للحفاظ على الأداء وسرعة التحميل
 */
export async function compressImage(
  file: File,
  maxDimension: number = 1600,
  quality: number = 0.8
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      resolve(file);
      return;
    }

    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let width = img.width;
      let height = img.height;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("تعذر قراءة ملف الصورة للضغط"));
    };

    img.src = url;
  });
}

/**
 * رفع الصورة الشخصية للصنايعي المدار إدارياً من المتصفح مباشرة إلى مخزن avatars
 * المسار النسبي الناتج: admin-managed/<uuid>.jpg
 */
export async function uploadAdminAvatar(file: File): Promise<string> {
  const compressedBlob = await compressImage(file, 1600, 0.8);

  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Math.random().toString(36).substring(2, 12) + Date.now().toString(36);

  const filePath = `admin-managed/${uuid}.jpg`;

  const supabase = createBrowserClient();
  const { error } = await supabase.storage
    .from("avatars")
    .upload(filePath, compressedBlob, {
      contentType: "image/jpeg",
      upsert: true,
    });

  if (error) {
    console.error("Failed to upload admin avatar:", error.message);
    throw new Error(`فشل رفع الصورة الشخصية: ${error.message}`);
  }

  return filePath;
}
