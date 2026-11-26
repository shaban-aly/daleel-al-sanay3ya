"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAccess } from "@/features/auth/queries";
import { mapMutationError } from "@/lib/actions";
import { buildTechnicianCacheTags } from "@/lib/cache-tags";
import { revalidateClientTags } from "@/lib/revalidate-client";
import { isValidUuid } from "@/lib/utils";
import {
  NON_CLIENT_ACTION_ERROR,
  SOFT_PURGE_NAME,
  SOFT_PURGE_REASON,
} from "./action-helpers";
import type { UserActionResult } from "./types";

interface SoftPurgeAffectedReview {
  technician_id?: string | null;
  category_slug?: string | null;
}

interface SoftPurgeRpcPayload {
  deleted_at?: string;
  banned_reason?: string;
  banned_at?: string;
  affected_reviews?: SoftPurgeAffectedReview[];
}

function parseSoftPurgeRpcPayload(raw: unknown): SoftPurgeRpcPayload {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  return {
    deleted_at:
      typeof record.deleted_at === "string" && record.deleted_at.trim()
        ? record.deleted_at
        : undefined,
    banned_reason:
      typeof record.banned_reason === "string" && record.banned_reason.trim()
        ? record.banned_reason
        : undefined,
    banned_at:
      typeof record.banned_at === "string" && record.banned_at.trim()
        ? record.banned_at
        : undefined,
    affected_reviews: Array.isArray(record.affected_reviews)
      ? (record.affected_reviews as SoftPurgeAffectedReview[])
      : undefined,
  };
}

function buildSoftPurgeRevalidationTags(
  affectedReviews: SoftPurgeAffectedReview[] | undefined
): string[] {
  if (!affectedReviews || affectedReviews.length === 0) {
    return [];
  }

  const tags = new Set<string>();
  for (const item of affectedReviews) {
    if (!item || typeof item !== "object") continue;
    const technicianId =
      typeof item.technician_id === "string" ? item.technician_id.trim() : "";
    if (!technicianId) continue;

    const categorySlug =
      typeof item.category_slug === "string" ? item.category_slug : null;
    const techTags = buildTechnicianCacheTags(technicianId, categorySlug, {
      includeListings: true,
      includeCategoriesTaxonomy: false,
    });
    for (const tag of techTags) {
      tags.add(tag);
    }
  }

  return Array.from(tags);
}

/**
 * حذف وتطهير بيانات العميل إدارياً بأمان عبر دالة RPC الذرية
 */
export async function softPurgeClientUserAction(userId: string): Promise<
  UserActionResult<{
    is_deleted: boolean;
    deleted_at: string;
    is_banned: boolean;
    banned_reason: string;
    banned_at: string;
    phone: null;
    full_name: string;
    profile_completed: boolean;
    reviews_count: number;
  }>
> {
  try {
    const cleanId = userId?.trim();
    if (!cleanId) {
      return { success: false, error: "معرف العميل مطلوب" };
    }
    if (!isValidUuid(cleanId)) {
      return { success: false, error: "معرف العميل غير صالح" };
    }

    const access = await verifyAdminAccess();
    if (!access.ok) {
      return { success: false, error: access.error };
    }

    const { data: rpcResult, error: rpcError } = await access.supabase.rpc(
      "admin_soft_purge_client",
      { p_user_id: cleanId }
    );

    if (rpcError) {
      console.error(
        "Error in admin_soft_purge_client RPC:",
        rpcError.message
      );
      return {
        success: false,
        error: mapMutationError(
          rpcError,
          "تعذر حذف وتطهير الحساب، يرجى المحاولة مرة أخرى",
          {
            "Invalid target account": NON_CLIENT_ACTION_ERROR,
          }
        ),
      };
    }

    const now = new Date().toISOString();
    const rpcData = parseSoftPurgeRpcPayload(rpcResult);
    const tags = buildSoftPurgeRevalidationTags(rpcData.affected_reviews);

    if (tags.length > 0) {
      await revalidateClientTags(tags);
    }
    revalidatePath("/users");
    revalidatePath("/reviews");
    revalidatePath("/");

    return {
      success: true,
      data: {
        is_deleted: true,
        deleted_at: rpcData.deleted_at ?? now,
        is_banned: true,
        banned_reason: rpcData.banned_reason || SOFT_PURGE_REASON,
        banned_at: rpcData.banned_at ?? now,
        phone: null,
        full_name: SOFT_PURGE_NAME,
        profile_completed: false,
        reviews_count: 0,
      },
    };
  } catch (err) {
    console.error("Exception in softPurgeClientUserAction:", err);
    return {
      success: false,
      error: "حدث خطأ غير متوقع أثناء حذف وتطهير الحساب",
    };
  }
}
