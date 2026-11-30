"use server";

import { revalidatePath } from "next/cache";
import { requireVerifiedTechActionSession } from "@/features/auth";
import {
  deleteUnreferencedStorageObject,
  ID_CARDS_BUCKET_LIMIT_BYTES,
  uploadGeneratedImageWithPrefix,
} from "@/lib/storage";
import type { ReuploadIdCardActionState } from "./types";

export async function reuploadRejectedIdCardAction(
  _prevState: ReuploadIdCardActionState,
  formData: FormData
): Promise<ReuploadIdCardActionState> {
  const session = await requireVerifiedTechActionSession();
  if (!session.ok) return { error: session.error };
  const { supabase, user } = session;

  const { data: tech, error: fetchError } = await supabase
    .from("technicians")
    .select("id, user_id, verification_status, id_card_path")
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !tech) {
    return { error: "تعذر العثور على ملف الصنايعي." };
  }

  if (tech.verification_status !== "rejected") {
    return { error: "لا يمكن إعادة رفع البطاقة إلا إذا كانت الحالة مرفوضة." };
  }

  const fileEntry = formData.get("idCard");
  const idCardFile = fileEntry instanceof File ? fileEntry : null;
  if (!idCardFile || idCardFile.size <= 0) {
    return {
      fieldErrors: {
        idCard: "يرجى اختيار أو تصوير صورة البطاقة الجديدة أولاً.",
      },
    };
  }

  const uploadRes = await uploadGeneratedImageWithPrefix({
    client: supabase,
    bucket: "id-cards",
    userId: user.id,
    filePrefix: "id-card",
    file: idCardFile,
    maxBytes: ID_CARDS_BUCKET_LIMIT_BYTES,
  });

  if (!uploadRes.ok) {
    return { fieldErrors: { idCard: uploadRes.error } };
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from("technicians")
    .update({ id_card_path: uploadRes.filePath })
    .eq("id", tech.id)
    .eq("user_id", user.id)
    .eq("verification_status", "rejected")
    .select("id")
    .maybeSingle();

  if (updateError || !updatedRow) {
    await deleteUnreferencedStorageObject(
      supabase,
      "id-cards",
      uploadRes.filePath,
      `${user.id}/`
    );
    if (updateError) {
      console.error(
        "[dashboard/verification-actions] ID reupload failed:",
        updateError.message
      );
    }
    return {
      error:
        !updatedRow && !updateError
          ? "تم تعديل حالة البطاقة بالفعل، يرجى تحديث الصفحة."
          : "تعذر تحديث صورة البطاقة حالياً، يرجى المحاولة مرة أخرى.",
    };
  }

  if (tech.id_card_path && tech.id_card_path !== uploadRes.filePath) {
    await deleteUnreferencedStorageObject(
      supabase,
      "id-cards",
      tech.id_card_path,
      `${user.id}/`
    );
  }

  revalidatePath("/dashboard");
  return { success: "تم رفع صورة البطاقة الجديدة وإرسالها للمراجعة بنجاح." };
}
