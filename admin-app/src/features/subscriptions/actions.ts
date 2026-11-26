"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import {
  isValidPositiveInt,
  mapMutationError,
  parseValidUuid,
  sanitizeStoragePath,
} from "@/lib/actions";
import {
  buildTechnicianCacheTags,
  extractRelationSlug,
} from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { getSignedUrl } from "@/lib/storage";
import type { SubscriptionActionResult } from "./types";

const MAX_NOTE_LENGTH = 1000;

/**
 * اعتماد وقبول طلب إيصال السداد وتمديد اشتراك الصنايعي ذرياً عبر RPC
 * عند تمرير days = null أو undefined يعتمد الخادم requested_days الخاصة بالباقة تلقائياً
 */
export async function approveSubscriptionRequestAction(
  requestId: string,
  days?: number | null,
  adminNote?: string
): Promise<SubscriptionActionResult<{ subscription_ends_at: string | null }>> {
  try {
    const validRequestId = parseValidUuid(requestId);
    if (!validRequestId) {
      return { success: false, error: "معرف الطلب غير صالح" };
    }

    if (
      days !== undefined &&
      days !== null &&
      !isValidPositiveInt(days, 1, 365)
    ) {
      return {
        success: false,
        error: "مدة التمديد يجب أن تكون عدداً صحيحاً بين 1 و 365 يوماً",
      };
    }

    const trimmedNote =
      typeof adminNote === "string" ? adminNote.trim() || null : null;
    if (trimmedNote && trimmedNote.length > MAX_NOTE_LENGTH) {
      return {
        success: false,
        error: `ملاحظة الإدارة يجب ألا تتجاوز ${MAX_NOTE_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data, error } = await access.supabase.rpc(
      "approve_subscription_request",
      {
        p_request_id: validRequestId,
        p_days: days ?? null,
        p_admin_note: trimmedNote,
      }
    );

    if (error) {
      console.error("Error approving subscription request:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل قبول الطلب"),
      };
    }

    revalidatePath("/subscriptions");
    revalidatePath("/technicians");
    revalidatePath("/");

    const { data: req, error: reqError } = await access.supabase
      .from("subscription_requests")
      .select("technician_id, technicians(categories(slug))")
      .eq("id", validRequestId)
      .maybeSingle();

    if (reqError) {
      console.error(
        "Error fetching subscription request metadata:",
        reqError.message
      );
    }

    const techRecord = req
      ? Array.isArray(req.technicians)
        ? req.technicians[0]
        : req.technicians
      : null;
    const categorySlug = extractRelationSlug(techRecord);
    const tags = buildTechnicianCacheTags(
      !reqError && req?.technician_id ? req.technician_id : "",
      !reqError ? categorySlug : null
    );
    await revalidateClientTags(tags);

    return {
      success: true,
      data: { subscription_ends_at: (data as string) || null },
    };
  } catch (err) {
    console.error("Exception in approveSubscriptionRequestAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء اعتماد طلب الاشتراك",
    };
  }
}

/**
 * رفض طلب إيصال السداد مع تسجيل سبب الرفض الإلزامي
 */
export async function rejectSubscriptionRequestAction(
  requestId: string,
  adminNote: string
): Promise<SubscriptionActionResult<void>> {
  try {
    const validRequestId = parseValidUuid(requestId);
    if (!validRequestId) {
      return { success: false, error: "معرف الطلب غير صالح" };
    }

    const trimmedNote = typeof adminNote === "string" ? adminNote.trim() : "";
    if (!trimmedNote) {
      return {
        success: false,
        error: "يجب كتابة سبب الرفض لتوضيحه للصنايعي",
      };
    }

    if (trimmedNote.length > MAX_NOTE_LENGTH) {
      return {
        success: false,
        error: `سبب الرفض يجب ألا يتجاوز ${MAX_NOTE_LENGTH} حرف`,
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.rpc("reject_subscription_request", {
      p_request_id: validRequestId,
      p_admin_note: trimmedNote,
    });

    if (error) {
      console.error("Error rejecting subscription request:", error.message);
      return {
        success: false,
        error: mapMutationError(error, "فشل رفض الطلب"),
      };
    }

    revalidatePath("/subscriptions");
    revalidatePath("/technicians");
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("Exception in rejectSubscriptionRequestAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء رفض طلب الاشتراك",
    };
  }
}

/**
 * توليد رابط موقع ومؤقت لمعاينة صورة إيصال السداد من Private Bucket
 */
export async function getSignedReceiptUrlAction(
  receiptPath: string
): Promise<SubscriptionActionResult<string>> {
  try {
    const safePath = sanitizeStoragePath(receiptPath);
    if (!safePath) {
      return { success: false, error: "مسار ملف الإيصال غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const url = await getSignedUrl("receipts", safePath, 300, access.supabase);
    if (!url) {
      return {
        success: false,
        error: "تعذر توليد رابط معاينة الإيصال أو أن الملف غير موجود",
      };
    }

    return { success: true, data: url };
  } catch (err) {
    console.error("Exception in getSignedReceiptUrlAction:", err);
    return {
      success: false,
      error: "حدث خطأ أثناء إعداد رابط معاينة الإيصال",
    };
  }
}
