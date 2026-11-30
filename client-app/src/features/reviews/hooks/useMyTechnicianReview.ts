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
  error: string | null;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
}

const REVIEW_FETCH_ERROR_MESSAGE =
  "تعذر تحميل حالة التقييم حالياً. يرجى المحاولة مرة أخرى.";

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
    error: string | null;
  }>({
    loadedForKey: null,
    isSelfTechnician: false,
    ownReview: null,
    error: null,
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

      const [reviewRes, selfTechRes] = await Promise.all([
        supabase
          .from("technician_reviews")
          .select(
            "id, technician_id, rating, comment, status, hidden_reason, created_at, updated_at"
          )
          .eq("technician_id", technicianId)
          .eq("user_id", userId)
          .maybeSingle(),
        supabase.rpc("is_own_technician", { p_technician_id: technicianId }),
      ]);

      if (reviewRes.error || selfTechRes.error) {
        setReviewState({
          loadedForKey: requestKey,
          isSelfTechnician: false,
          ownReview: null,
          error: REVIEW_FETCH_ERROR_MESSAGE,
        });
        return;
      }

      setReviewState({
        loadedForKey: requestKey,
        isSelfTechnician: selfTechRes.data === true,
        ownReview: (reviewRes.data as OwnReview | null) ?? null,
        error: null,
      });
    } catch {
      setReviewState({
        loadedForKey: requestKey,
        isSelfTechnician: false,
        ownReview: null,
        error: REVIEW_FETCH_ERROR_MESSAGE,
      });
    }
  }, [technicianId, userId]);

  const retry = useCallback(async () => {
    setReviewState((prev) => ({
      ...prev,
      loadedForKey: null,
      error: null,
    }));
    await loadReviewState();
  }, [loadReviewState]);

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
    isSelfTechnician:
      activeKey && !isReviewLoading ? reviewState.isSelfTechnician : false,
    ownReview: activeKey && !isReviewLoading ? reviewState.ownReview : null,
    error: activeKey && !isReviewLoading ? reviewState.error : null,
    refresh: loadReviewState,
    retry,
  };
}
