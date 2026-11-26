"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Hook خفيف لمراقبة وجود جلسة مسجلة في المتصفح لعرض زر تسجيل الخروج في الهيدر
 */
export function useTechSession() {
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setIsAuthenticated(false);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      setIsAuthenticated(Boolean(!error && user));
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const timer = window.setTimeout(() => {
      void checkSession();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setIsAuthenticated(false);
        return;
      }
      void checkSession();
    });

    return () => {
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [checkSession, pathname]);

  return { isAuthenticated };
}
