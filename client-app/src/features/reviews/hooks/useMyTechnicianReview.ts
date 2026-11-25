"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLIENT_AUTH_CHANGED_EVENT } from "@/features/client-auth/hooks/useClientSignOut";
import { verifyClientExclusiveRole } from "@/features/client-auth/sync-profile";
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

const UNAUTHENTICATED_STATE: Omit<MyTechnicianReviewState, "refresh"> = {
  isLoading: false,
  isAuthenticated: false,
  profileCompleted: false,
  isBanned: false,
  isDeleted: false,
  isSelfTechnician: false,
  ownReview: null,
};

/**
 * Hook لجلب حالة العميل المسجل وتقييمه الشخصي الحالي على صنايعي محدد
 * يقرأ عبر عميل المتصفح دون التأثير على كاش ISR العام لصفحة الصنايعي.
 */
export function useMyTechnicianReview(
  technicianId: string
): MyTechnicianReviewState {
  const [state, setState] = useState<Omit<MyTechnicianReviewState, "refresh">>({
    ...UNAUTHENTICATED_STATE,
    isLoading: true,
  });

  const load = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setState(UNAUTHENTICATED_STATE);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user || !Boolean(user.email_confirmed_at)) {
        setState(UNAUTHENTICATED_STATE);
        return;
      }

      const roleCheck = await verifyClientExclusiveRole(supabase);
      if (!roleCheck.allowed) {
        if (roleCheck.blockedRole) {
          await supabase.auth.signOut({ scope: "local" });
        }
        setState(UNAUTHENTICATED_STATE);
        return;
      }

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

      const [profileRes, reviewRes, isSelfTechnician] = await Promise.all([
        supabase
          .from("client_profiles")
          .select("profile_completed, is_banned, is_deleted")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("technician_reviews")
          .select(
            "id, technician_id, rating, comment, status, hidden_reason, created_at, updated_at"
          )
          .eq("technician_id", technicianId)
          .eq("user_id", user.id)
          .maybeSingle(),
        checkOwnTechnician(),
      ]);

      setState({
        isLoading: false,
        isAuthenticated: true,
        profileCompleted: profileRes.data?.profile_completed ?? false,
        isBanned: profileRes.data?.is_banned ?? false,
        isDeleted: profileRes.data?.is_deleted ?? false,
        isSelfTechnician,
        ownReview: (reviewRes.data as OwnReview | null) ?? null,
      });
    } catch {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [technicianId]);

  useEffect(() => {
    const supabase = createClient();
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setState(UNAUTHENTICATED_STATE);
        return;
      }
      void load();
    });

    const handleAuthChanged = () => {
      void load();
    };

    window.addEventListener(CLIENT_AUTH_CHANGED_EVENT, handleAuthChanged);

    return () => {
      window.clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener(CLIENT_AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [load]);

  return {
    ...state,
    refresh: load,
  };
}
