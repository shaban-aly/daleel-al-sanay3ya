"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { CACHE_TAGS } from "@/lib/cache";
import { sanitizeEgyptianPhone } from "@/lib/utils";
import { requireVerifiedClient } from "./server-guard";
import { getSafeNextPath } from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

const REVIEW_REVALIDATION_BATCH_SIZE = 200;

export async function completeClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  const fieldValues = { full_name: fullName, phone: rawPhone };

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldValues,
      fieldErrors: {
        full_name: "يرجى إدخال اسم صحيح بين حرفين و80 حرفاً.",
      },
    };
  }

  let sanitizedPhone: string | null = null;
  if (rawPhone.length > 0) {
    sanitizedPhone = sanitizeEgyptianPhone(rawPhone);
    if (!sanitizedPhone) {
      return {
        fieldValues,
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const guard = await requireVerifiedClient({ syncIfMissing: true });
  if (!guard.ok) {
    switch (guard.status) {
      case "unauthenticated":
        redirect(`/login?next=${encodeURIComponent(safeNext)}`);
      case "unconfirmed":
        await guard.supabase.auth.signOut({ scope: "local" });
        redirect("/login?error=unconfirmed");
      case "blocked_role":
        await guard.supabase.auth.signOut({ scope: "local" });
        redirect(`/login?error=wrong_role_${guard.blockedRole}`);
      case "verification_failed":
        return {
          fieldValues,
          error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        };
      case "profile_sync_error":
        return {
          fieldValues,
          error: "تعذر تحميل بيانات الحساب. يرجى المحاولة مرة أخرى.",
        };
      case "banned_or_deleted":
        return {
          fieldValues,
          error: "حسابك مقيد ولا يمكن تعديل بياناته.",
        };
      case "incomplete_profile":
        return {
          fieldValues,
          error: "تعذر تحميل بيانات الحساب. يرجى المحاولة مرة أخرى.",
        };
    }
  }

  const { supabase, user } = guard;

  const { error } = await supabase
    .from("client_profiles")
    .update({
      full_name: fullName,
      phone: sanitizedPhone,
      profile_completed: true,
    })
    .eq("user_id", user.id);

  if (error) {
    console.error("Error completing client profile:", error);
    return {
      fieldValues,
      error: "حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى.",
    };
  }

  revalidatePath("/login");
  revalidatePath("/complete-profile");
  revalidatePath("/account");
  const nextPathname = safeNext.split(/[?#]/)[0];
  if (
    nextPathname &&
    nextPathname.startsWith("/") &&
    nextPathname !== "/login" &&
    nextPathname !== "/complete-profile" &&
    nextPathname !== "/account"
  ) {
    revalidatePath(nextPathname);
  }

  return {
    success: "تم حفظ بياناتك بنجاح، جاري المتابعة...",
    redirectTo: safeNext,
  };
}

export async function updateClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();

  const fieldValues = { full_name: fullName, phone: rawPhone };

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      fieldValues,
      fieldErrors: {
        full_name: "يرجى إدخال اسم صحيح بين حرفين و80 حرفاً.",
      },
    };
  }

  let sanitizedPhone: string | null = null;
  if (rawPhone.length > 0) {
    sanitizedPhone = sanitizeEgyptianPhone(rawPhone);
    if (!sanitizedPhone) {
      return {
        fieldValues,
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const guard = await requireVerifiedClient({ syncIfMissing: false });
  if (!guard.ok) {
    switch (guard.status) {
      case "unauthenticated":
        return { fieldValues, error: "يجب تسجيل الدخول أولاً." };
      case "unconfirmed":
        await guard.supabase.auth.signOut({ scope: "local" });
        return {
          fieldValues,
          error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تعديل البيانات.",
        };
      case "blocked_role":
        await guard.supabase.auth.signOut({ scope: "local" });
        return {
          fieldValues,
          error: getBlockedRoleErrorMessage(guard.blockedRole),
        };
      case "verification_failed":
        return {
          fieldValues,
          error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
        };
      case "profile_sync_error":
        return {
          fieldValues,
          error:
            "تعذر العثور على ملف حسابك. يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.",
        };
      case "banned_or_deleted":
        return {
          fieldValues,
          error: "حسابك مقيد ولا يمكن تعديل البيانات.",
        };
      case "incomplete_profile":
        return {
          fieldValues,
          error: "تعذر التحقق من بيانات الحساب حالياً.",
        };
    }
  }

  const { supabase, user } = guard;

  const { data: updatedProfile, error } = await supabase
    .from("client_profiles")
    .update({
      full_name: fullName,
      phone: sanitizedPhone,
      profile_completed: true,
    })
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (error || !updatedProfile) {
    if (error) {
      console.error("Error updating client profile:", error);
    }
    return {
      fieldValues,
      error: "تعذر حفظ التعديلات. يرجى المحاولة مرة أخرى.",
    };
  }

  // تحديث أسماء المقيّمين في كافة صفحات الصنايعية التي قيّمها العميل
  const technicianIds = new Set<string>();
  let offset = 0;

  while (true) {
    const { data: batch, error: batchError } = await supabase
      .from("technician_reviews")
      .select("technician_id")
      .eq("user_id", user.id)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + REVIEW_REVALIDATION_BATCH_SIZE - 1);

    if (batchError || !batch || batch.length === 0) {
      break;
    }

    for (const rev of batch) {
      if (rev.technician_id) {
        technicianIds.add(rev.technician_id);
      }
    }

    if (batch.length < REVIEW_REVALIDATION_BATCH_SIZE) {
      break;
    }
    offset += REVIEW_REVALIDATION_BATCH_SIZE;
  }

  for (const techId of technicianIds) {
    revalidateTag(CACHE_TAGS.technician(techId), { expire: 0 });
  }

  revalidatePath("/account");
  return { success: "تم حفظ بياناتك بنجاح." };
}
