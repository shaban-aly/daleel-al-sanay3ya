"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface TechSessionState {
  isAuthenticated: boolean;
  isChecking: boolean;
}

/**
 * Hook خفيف لمراقبة وجود جلسة مسجلة في المتصفح بدون أي طلبات شبكة عند غياب الجلسة
 */
export function useTechSession(): TechSessionState {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const checkSession = useCallback(async (isMounted?: () => boolean) => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (isMounted && !isMounted()) return;

      if (!session) {
        setIsAuthenticated(false);
        setIsChecking(false);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (isMounted && !isMounted()) return;

      setIsAuthenticated(Boolean(!error && user));
    } catch {
      if (isMounted && !isMounted()) return;
      setIsAuthenticated(false);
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

  return { isAuthenticated, isChecking };
}
