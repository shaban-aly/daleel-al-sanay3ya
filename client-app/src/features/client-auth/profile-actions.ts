"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CACHE_TAGS } from "@/lib/cache";
import { sanitizeEgyptianPhone } from "@/lib/utils";
import {
  getSafeNextPath,
  syncClientProfile,
  verifyClientExclusiveRole,
} from "./sync-profile";
import {
  getBlockedRoleErrorMessage,
  type ClientAuthActionState,
} from "./types";

export async function completeClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const safeNext = getSafeNextPath(String(formData.get("next") || "/"));

  if (fullName.length < 2 || fullName.length > 80) {
    return {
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
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }

  if (!user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=unconfirmed");
  }

  const {
    profile,
    isBanned,
    isDeleted,
    blockedRole,
    roleVerificationFailed,
  } = await syncClientProfile(supabase, user);

  if (blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    redirect(`/login?error=wrong_role_${blockedRole}`);
  }

  if (roleVerificationFailed) {
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  if (!profile) {
    return { error: "تعذر تحميل بيانات الحساب. يرجى المحاولة مرة أخرى." };
  }

  if (isBanned || isDeleted) {
    return { error: "حسابك مقيد ولا يمكن تعديل بياناته." };
  }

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
    return { error: "حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/complete-profile");
  revalidatePath("/account");
  redirect(safeNext);
}

export async function updateClientProfileAction(
  _prevState: ClientAuthActionState,
  formData: FormData
): Promise<ClientAuthActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return {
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
        fieldErrors: {
          phone:
            "رقم الهاتف غير صالح. يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).",
        },
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "يجب تسجيل الدخول أولاً." };
  }

  if (!user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تعديل البيانات." };
  }

  const roleCheck = await verifyClientExclusiveRole(supabase);
  if (roleCheck.blockedRole) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: getBlockedRoleErrorMessage(roleCheck.blockedRole) };
  }
  if (!roleCheck.allowed) {
    return {
      error: "تعذر التحقق من صلاحية الحساب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }

  const { data: currentProfile, error: profileError } = await supabase
    .from("client_profiles")
    .select("user_id, is_banned, is_deleted")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Error reading client profile before update:", profileError);
    return { error: "تعذر التحقق من بيانات الحساب حالياً." };
  }

  if (!currentProfile) {
    return {
      error: "تعذر العثور على ملف حسابك. يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.",
    };
  }

  if (currentProfile.is_banned || currentProfile.is_deleted) {
    return { error: "حسابك مقيد ولا يمكن تعديل البيانات." };
  }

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
    return { error: "تعذر حفظ التعديلات. يرجى المحاولة مرة أخرى." };
  }

  // تحديث أسماء المقيّمين في صفحات الصنايعية التي قيّمها العميل
  const { data: authoredReviews } = await supabase
    .from("technician_reviews")
    .select("technician_id")
    .eq("user_id", user.id)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(30);

  for (const rev of authoredReviews || []) {
    if (rev.technician_id) {
      revalidateTag(CACHE_TAGS.technician(rev.technician_id), { expire: 0 });
    }
  }

  revalidatePath("/account");
  return { success: "تم حفظ بياناتك بنجاح." };
}
