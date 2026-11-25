"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSafeNextPath } from "../sync-profile";

/**
 * Hook لتشغيل تسجيل الدخول عبر حساب Google مع PKCE OAuth
 * معزول داخل hooks/ للالتزام بحظر استيراد Supabase داخل components/
 */
export function useGoogleSignIn(nextPath?: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const safeNext = getSafeNextPath(nextPath);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        safeNext
      )}`;

      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });

      if (authError) {
        setError("تعذر بدء تسجيل الدخول بحساب Google. يرجى المحاولة مرة أخرى.");
        setIsLoading(false);
      }
    } catch {
      setError("حدث خطأ غير متوقع أثناء الاتصال بخدمة تسجيل الدخول.");
      setIsLoading(false);
    }
  }, [nextPath]);

  return { signInWithGoogle, isLoading, error };
}
