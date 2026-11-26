"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError, parseValidUuid } from "@/lib/actions";
import type {
  ServiceRequestActionResult,
  ServiceRequestStatus,
} from "./types";

const VALID_STATUSES: ReadonlyArray<ServiceRequestStatus> = [
  "new",
  "in_progress",
  "completed",
  "cancelled",
];

const MAX_ADMIN_NOTE_LENGTH = 1000;

/**
 * تحديث حالة طلب توفير فني والملاحظة الإدارية
 */
export async function updateServiceRequestAction(input: {
  id: string;
  status: ServiceRequestStatus;
  adminNote?: string | null;
}): Promise<
  ServiceRequestActionResult<{
    status: ServiceRequestStatus;
    admin_note: string | null;
    reviewed_by: string;
    reviewed_at: string;
    updated_at: string;
  }>
> {
  try {
    const id = parseValidUuid(input.id);
    if (!id) {
      return { success: false, error: "معرف الطلب غير صالح" };
    }

    if (!VALID_STATUSES.includes(input.status)) {
      return { success: false, error: "حالة الطلب غير صالحة" };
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
      .from("service_requests")
      .update({
        status: input.status,
        admin_note: normalizedNote,
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt,
      })
      .eq("id", id)
      .select("id, updated_at")
      .maybeSingle();

    if (error) {
      console.error("Error updating service request:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "تعذر تحديث حالة الطلب"),
      };
    }

    if (!data) {
      return { success: false, error: "الطلب غير موجود أو تم حذفه" };
    }

    revalidatePath("/service-requests");
    revalidatePath("/");

    return {
      success: true,
      data: {
        status: input.status,
        admin_note: normalizedNote,
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt,
        updated_at: data.updated_at ?? reviewedAt,
      },
    };
  } catch (err) {
    console.error("Exception in updateServiceRequestAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حفظ التعديلات",
    };
  }
}

/**
 * حذف طلب توفير فني نهائياً من قاعدة البيانات
 */
export async function deleteServiceRequestAction(
  id: string
): Promise<ServiceRequestActionResult<void>> {
  try {
    const cleanId = parseValidUuid(id);
    if (!cleanId) {
      return { success: false, error: "معرف الطلب غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase
      .from("service_requests")
      .delete()
      .eq("id", cleanId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Error deleting service request:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "تعذر حذف الطلب"),
      };
    }

    if (!data) {
      return {
        success: false,
        error: "الطلب غير موجود أو تم حذفه بالفعل",
      };
    }

    revalidatePath("/service-requests");
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("Exception in deleteServiceRequestAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف الطلب",
    };
  }
}
