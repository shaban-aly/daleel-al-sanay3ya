"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { verifyClientExclusiveRole } from "../sync-profile";
import { CLIENT_AUTH_CHANGED_EVENT } from "./useClientSignOut";

export interface ClientSessionSummary {
  user: User | null;
  fullName: string | null;
  profileCompleted: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isLoading: boolean;
}

const EMPTY_SESSION: ClientSessionSummary = {
  user: null,
  fullName: null,
  profileCompleted: false,
  isBanned: false,
  isDeleted: false,
  isLoading: false,
};

/**
 * Hook خفيف لجلب ملخص جلسة العميل في الجزر التفاعلية (Client Islands)
 * دون لمس SSR cookies أو التأثير على كاش ISR للصفحات العامة.
 */
export function useClientSession(): ClientSessionSummary {
  const pathname = usePathname();
  const [state, setState] = useState<ClientSessionSummary>({
    ...EMPTY_SESSION,
    isLoading: true,
  });

  const loadSession = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setState(EMPTY_SESSION);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user || !user.email_confirmed_at) {
        setState(EMPTY_SESSION);
        return;
      }

      const roleCheck = await verifyClientExclusiveRole(supabase);
      if (!roleCheck.allowed) {
        if (roleCheck.blockedRole) {
          await supabase.auth.signOut({ scope: "local" });
        }
        setState(EMPTY_SESSION);
        return;
      }

      const { data: profile } = await supabase
        .from("client_profiles")
        .select("full_name, profile_completed, is_banned, is_deleted")
        .eq("user_id", user.id)
        .maybeSingle();

      const metaName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : null;

      setState({
        user,
        fullName: profile?.full_name || metaName || "حسابي",
        profileCompleted: profile?.profile_completed ?? false,
        isBanned: profile?.is_banned ?? false,
        isDeleted: profile?.is_deleted ?? false,
        isLoading: false,
      });
    } catch {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSession();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [pathname, loadSession]);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setState(EMPTY_SESSION);
        return;
      }
      void loadSession();
    });

    const handleAuthChanged = () => {
      void loadSession();
    };

    window.addEventListener(CLIENT_AUTH_CHANGED_EVENT, handleAuthChanged);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener(CLIENT_AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [loadSession]);

  return state;
}
