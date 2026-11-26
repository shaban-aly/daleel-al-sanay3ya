"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import { isValidUuid } from "@/lib/utils";
import type { ContactMessageStatus, MessageActionResult } from "./types";

const VALID_STATUSES: ReadonlyArray<ContactMessageStatus> = [
  "new",
  "read",
  "replied",
  "archived",
];

const MAX_ADMIN_NOTE_LENGTH = 1000;

/**
 * تحديث حالة رسالة التواصل والملاحظة الإدارية
 */
export async function updateContactMessageAction(input: {
  id: string;
  status: ContactMessageStatus;
  adminNote?: string | null;
}): Promise<
  MessageActionResult<{
    status: ContactMessageStatus;
    admin_note: string | null;
    reviewed_by: string;
    reviewed_at: string;
  }>
> {
  try {
    const id = typeof input.id === "string" ? input.id.trim() : "";
    if (!id || !isValidUuid(id)) {
      return { success: false, error: "معرف الرسالة غير صالح" };
    }

    if (!VALID_STATUSES.includes(input.status)) {
      return { success: false, error: "حالة الرسالة غير صالحة" };
    }

    const trimmedNote =
      typeof input.adminNote === "string" ? input.adminNote.trim() : "";

    if (trimmedNote.length > MAX_ADMIN_NOTE_LENGTH) {
      return {
        success: false,
        error: `يجب ألا تتجاوز الملاحظة الإدارية ${MAX_ADMIN_NOTE_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const normalizedNote = trimmedNote.length > 0 ? trimmedNote : null;
    const reviewedAt = new Date().toISOString();

    const { data, error } = await access.supabase
      .from("contact_messages")
      .update({
        status: input.status,
        admin_note: normalizedNote,
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error updating contact message:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "تعذر تحديث الرسالة"),
      };
    }

    if (!data) {
      return { success: false, error: "الرسالة غير موجودة أو تم حذفها" };
    }

    revalidatePath("/messages");
    revalidatePath("/");

    return {
      success: true,
      data: {
        status: input.status,
        admin_note: normalizedNote,
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt,
      },
    };
  } catch (err) {
    console.error("Exception in updateContactMessageAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حفظ التعديلات",
    };
  }
}

/**
 * حذف رسالة تواصل نهائياً من قاعدة البيانات
 */
export async function deleteContactMessageAction(
  id: string
): Promise<MessageActionResult<void>> {
  try {
    const cleanId = typeof id === "string" ? id.trim() : "";
    if (!cleanId || !isValidUuid(cleanId)) {
      return { success: false, error: "معرف الرسالة غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase
      .from("contact_messages")
      .delete()
      .eq("id", cleanId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error deleting contact message:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "تعذر حذف الرسالة"),
      };
    }

    if (!data) {
      return {
        success: false,
        error: "الرسالة غير موجودة أو تم حذفها بالفعل",
      };
    }

    revalidatePath("/messages");
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("Exception in deleteContactMessageAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف الرسالة",
    };
  }
}
