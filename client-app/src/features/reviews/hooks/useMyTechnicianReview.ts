"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useClientSession } from "@/features/client-auth/hooks/useClientSession";
import type { OwnReview } from "../types";

export interface MyTechnicianReviewState {
  isLoading: boolean;
  isAuthenticated: boolean;
  profileCompleted: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isSelfTechnician: boolean;
  ownReview: OwnReview | null;
  refresh: () => Promise<void>;
}

/**
 * Hook لجلب تقييم العميل الشخصي الحالي على صنايعي محدد
 * يقرأ حالة الجلسة والملف الشخصي مباشرة من ClientSessionProvider
 * ولا يجري أي استعلامات شبكة للزوار.
 */
export function useMyTechnicianReview(
  technicianId: string
): MyTechnicianReviewState {
  const {
    user,
    profileCompleted,
    isBanned,
    isDeleted,
    isLoading: isSessionLoading,
  } = useClientSession();

  const [reviewState, setReviewState] = useState<{
    loadedForKey: string | null;
    isSelfTechnician: boolean;
    ownReview: OwnReview | null;
  }>({
    loadedForKey: null,
    isSelfTechnician: false,
    ownReview: null,
  });

  const userId = user?.id ?? null;
  const activeKey = userId && technicianId ? `${userId}:${technicianId}` : null;

  const loadReviewState = useCallback(async () => {
    if (!userId || !technicianId) {
      return;
    }

    const requestKey = `${userId}:${technicianId}`;
    try {
      const supabase = createClient();

      const checkOwnTechnician = async (): Promise<boolean> => {
        try {
          const { data, error: rpcError } = await supabase.rpc(
            "is_own_technician",
            { p_technician_id: technicianId }
          );
          if (rpcError) return false;
          return data === true;
        } catch {
          return false;
        }
      };

      const [reviewRes, selfTech] = await Promise.all([
        supabase
          .from("technician_reviews")
          .select(
            "id, technician_id, rating, comment, status, hidden_reason, created_at, updated_at"
          )
          .eq("technician_id", technicianId)
          .eq("user_id", userId)
          .maybeSingle(),
        checkOwnTechnician(),
      ]);

      setReviewState({
        loadedForKey: requestKey,
        isSelfTechnician: selfTech,
        ownReview: (reviewRes.data as OwnReview | null) ?? null,
      });
    } catch {
      setReviewState((prev) => ({
        ...prev,
        loadedForKey: requestKey,
      }));
    }
  }, [technicianId, userId]);

  useEffect(() => {
    if (isSessionLoading || !activeKey) return;

    const timer = window.setTimeout(() => {
      void loadReviewState();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeKey, isSessionLoading, loadReviewState]);

  const isReviewLoading =
    Boolean(activeKey) && reviewState.loadedForKey !== activeKey;

  return {
    isLoading: isSessionLoading || isReviewLoading,
    isAuthenticated: Boolean(userId),
    profileCompleted,
    isBanned,
    isDeleted,
    isSelfTechnician: activeKey && !isReviewLoading ? reviewState.isSelfTechnician : false,
    ownReview: activeKey && !isReviewLoading ? reviewState.ownReview : null,
    refresh: loadReviewState,
  };
}
