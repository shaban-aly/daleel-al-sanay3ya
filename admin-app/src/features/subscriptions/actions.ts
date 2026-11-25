"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { getSignedUrl } from "@/lib/storage";
import { revalidateClientTags } from "@/lib/revalidate-client";
import type { SubscriptionActionResult } from "./types";

function getSubscriptionCategorySlug(req: unknown): string | null {
  if (!req || typeof req !== "object") return null;
  const technicians = (req as { technicians?: unknown }).technicians;
  const tech = Array.isArray(technicians) ? technicians[0] : technicians;
  if (!tech || typeof tech !== "object") return null;

  const categories = (tech as { categories?: unknown }).categories;
  const cat = Array.isArray(categories) ? categories[0] : categories;
  if (!cat || typeof cat !== "object") return null;

  const slug = (cat as { slug?: unknown }).slug;
  return typeof slug === "string" ? slug : null;
}

/**
 * اعتماد وقبول طلب إيصال السداد وتمديد اشتراك الصنايعي ذرياً عبر RPC
 */
export async function approveSubscriptionRequestAction(
  requestId: string,
  days: number = 30,
  adminNote?: string
): Promise<SubscriptionActionResult<{ subscription_ends_at: string | null }>> {
  try {
    if (!requestId) {
      return { success: false, error: "معرف الطلب مطلوب" };
    }

    if (days <= 0 || days > 365) {
      return {
        success: false,
        error: "مدة التمديد يجب أن تكون بين يوم واحد وسنة كحد أقصى",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: req } = await access.supabase
      .from("subscription_requests")
      .select("technician_id, technicians(categories(slug))")
      .eq("id", requestId)
      .maybeSingle();

    const { data, error } = await access.supabase.rpc(
      "approve_subscription_request",
      {
        p_request_id: requestId,
        p_days: days,
        p_admin_note: adminNote?.trim() || null,
      }
    );

    if (error) {
      console.error("Error approving subscription request:", error.message);
      return {
        success: false,
        error: `فشل قبول الطلب: ${error.message}`,
      };
    }

    revalidatePath("/subscriptions");
    revalidatePath("/technicians");
    revalidatePath("/");

    const tags = ["home:featured", "taxonomy:categories"];
    if (req?.technician_id) {
      tags.push(`technician:${req.technician_id}`);
    }
    const categorySlug = getSubscriptionCategorySlug(req);
    if (categorySlug) {
      tags.push(`category:${categorySlug}`);
    }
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
    if (!requestId) {
      return { success: false, error: "معرف الطلب مطلوب" };
    }

    const trimmedNote = adminNote?.trim();
    if (!trimmedNote) {
      return {
        success: false,
        error: "يجب كتابة سبب الرفض لتوضيحه للصنايعي",
      };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { error } = await access.supabase.rpc("reject_subscription_request", {
      p_request_id: requestId,
      p_admin_note: trimmedNote,
    });

    if (error) {
      console.error("Error rejecting subscription request:", error.message);
      return {
        success: false,
        error: `فشل رفض الطلب: ${error.message}`,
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
    if (!receiptPath) {
      return { success: false, error: "مسار ملف الإيصال غير متوفر" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const url = await getSignedUrl("receipts", receiptPath, 300, access.supabase);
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
