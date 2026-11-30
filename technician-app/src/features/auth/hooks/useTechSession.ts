"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface TechSessionProfile {
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  categoryName: string | null;
  areaName: string | null;
  hasTechnicianRecord: boolean;
}

export interface TechSessionState {
  isAuthenticated: boolean;
  isChecking: boolean;
  profile: TechSessionProfile | null;
}

function extractJoinedName(relation: unknown): string | null {
  if (Array.isArray(relation)) {
    const first = relation[0] as { name?: unknown } | undefined;
    return typeof first?.name === "string" ? first.name : null;
  }
  if (relation && typeof relation === "object") {
    const obj = relation as { name?: unknown };
    return typeof obj.name === "string" ? obj.name : null;
  }
  return null;
}

/**
 * Hook خفيف لمراقبة جلسة الصنايعي وملخص ملفه بدون أي طلبات شبكة عند غياب الجلسة
 */
export function useTechSession(): TechSessionState {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [profile, setProfile] = useState<TechSessionProfile | null>(null);

  const checkSession = useCallback(async (isMounted?: () => boolean) => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (isMounted && !isMounted()) return;

      if (!session) {
        setIsAuthenticated(false);
        setProfile(null);
        setIsChecking(false);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (isMounted && !isMounted()) return;

      if (error || !user) {
        setIsAuthenticated(false);
        setProfile(null);
        return;
      }

      setIsAuthenticated(true);

      const metaFullName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.trim() || null
          : null;

      const { data: techData, error: techError } = await supabase
        .from("technicians")
        .select(
          "full_name, avatar_url, verification_status, is_active, categories(name), areas(name)"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (isMounted && !isMounted()) return;

      if (!techError && techData) {
        setProfile({
          email: user.email ?? null,
          fullName: techData.full_name ?? metaFullName,
          avatarUrl: techData.avatar_url ?? null,
          categoryName: extractJoinedName(techData.categories),
          areaName: extractJoinedName(techData.areas),
          hasTechnicianRecord: true,
        });
      } else {
        setProfile({
          email: user.email ?? null,
          fullName: metaFullName,
          avatarUrl: null,
          categoryName: null,
          areaName: null,
          hasTechnicianRecord: false,
        });
      }
    } catch {
      if (isMounted && !isMounted()) return;
      setIsAuthenticated(false);
      setProfile(null);
    } finally {
      if (!isMounted || isMounted()) {
        setIsChecking(false);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const isMounted = () => mounted;
    const supabase = createClient();

    const timer = window.setTimeout(() => {
      void checkSession(isMounted);
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "INITIAL_SESSION") {
        return;
      }

      if (event === "SIGNED_OUT" || !session) {
        setIsAuthenticated(false);
        setProfile(null);
        setIsChecking(false);
        return;
      }

      void checkSession(isMounted);
    });

    return () => {
      mounted = false;
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [checkSession]);

  return { isAuthenticated, isChecking, profile };
}
