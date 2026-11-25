import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { syncClientProfile } from "./sync-profile";
import type {
  BlockedAccountRole,
  ClientProfile,
  ClientReviewSummary,
} from "./types";

export interface CurrentClientSession {
  user: User | null;
  profile: ClientProfile | null;
  blockedRole?: BlockedAccountRole | null;
  roleVerificationFailed?: boolean;
  isEmailUnconfirmed?: boolean;
}

/**
 * جلب بيانات العميل المسجل حالياً مع مزامنة ملفه الشخصي
 * يُستخدم حصراً في مسارات /account و /complete-profile و /reset-password
 */
export async function getCurrentClientProfile(): Promise<CurrentClientSession> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { user: null, profile: null };
    }

    if (!user.email_confirmed_at) {
      return { user: null, profile: null, isEmailUnconfirmed: true };
    }

    const { profile, blockedRole, roleVerificationFailed } =
      await syncClientProfile(supabase, user);
    if (blockedRole || roleVerificationFailed) {
      return {
        user: null,
        profile: null,
        blockedRole: blockedRole ?? null,
        roleVerificationFailed: Boolean(roleVerificationFailed),
      };
    }
    return { user, profile };
  } catch (err) {
    console.error("Error getting current client profile:", err);
    return { user: null, profile: null };
  }
}

/**
 * جلب قائمة تقييمات العميل الشخصية لعرضها في صفحة الحساب (/account)
 */
export async function getMyClientReviews(
  userId: string
): Promise<ClientReviewSummary[]> {
  if (!userId) return [];

  try {
    const supabase = await createClient();

    const { data: reviews, error } = await supabase
      .from("technician_reviews")
      .select(
        "id, technician_id, rating, comment, status, hidden_reason, created_at, updated_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);

    if (error || !reviews || reviews.length === 0) {
      if (error) {
        console.error("Error fetching client reviews:", error);
      }
      return [];
    }

    const techIds = Array.from(
      new Set(reviews.map((r) => r.technician_id).filter(Boolean))
    );

    const publicClient = createPublicClient();
    const { data: techs } = await publicClient
      .from("public_technicians")
      .select("id, full_name, category_id, category_name")
      .in("id", techIds)
      .limit(50);

    const categoryIds = Array.from(
      new Set((techs || []).map((t) => t.category_id).filter(Boolean))
    );

    const categorySlugMap = new Map<string, string>();
    if (categoryIds.length > 0) {
      const { data: cats } = await publicClient
        .from("categories")
        .select("id, slug")
        .in("id", categoryIds)
        .limit(50);

      for (const cat of cats || []) {
        if (cat.id && cat.slug) {
          categorySlugMap.set(cat.id, cat.slug);
        }
      }
    }

    const techMap = new Map<
      string,
      { full_name: string; category_name: string; category_slug: string | null }
    >();

    for (const t of techs || []) {
      techMap.set(t.id, {
        full_name: t.full_name,
        category_name: t.category_name,
        category_slug: t.category_id
          ? categorySlugMap.get(t.category_id) || null
          : null,
      });
    }

    return reviews.map((r) => {
      const tech = techMap.get(r.technician_id);
      return {
        id: r.id,
        technician_id: r.technician_id,
        technician_name: tech?.full_name || "صنايعي غير متاح حالياً",
        technician_category: tech?.category_name || "غير محدد",
        technician_category_slug: tech?.category_slug || null,
        rating: r.rating,
        comment: r.comment,
        status: r.status === "hidden" ? "hidden" : "published",
        hidden_reason: r.hidden_reason,
        created_at: r.created_at,
        updated_at: r.updated_at,
      };
    });
  } catch (err) {
    console.error("Unexpected error in getMyClientReviews:", err);
    return [];
  }
}
