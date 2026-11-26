import { compressImageForUpload, type UploadResult } from "@/lib/storage";
import { uploadAdminAvatarAction } from "./management-actions";

/**
 * ضغط الصورة الشخصية في المتصفح ثم رفعها عبر Server Action بصلاحيات الأدمن
 */
export async function uploadAdminAvatar(file: File): Promise<UploadResult> {
  try {
    const compressed = await compressImageForUpload(file);
    if (!compressed.ok) {
      return { ok: false, error: compressed.error };
    }

    const formData = new FormData();
    formData.append("file", compressed.file);

    const res = await uploadAdminAvatarAction(formData);
    if (!res.success || !res.data?.filePath) {
      return {
        ok: false,
        error:
          (!res.success ? res.error : null) ||
          "فشل رفع الصورة، يرجى المحاولة مرة أخرى",
      };
    }

    return { ok: true, filePath: res.data.filePath };
  } catch {
    return {
      ok: false,
      error: "حدث خطأ غير متوقع أثناء ضغط أو رفع الصورة",
    };
  }
}
