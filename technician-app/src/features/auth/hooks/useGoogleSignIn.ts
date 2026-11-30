"use client";

import { useCallback, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Hook لتسجيل الدخول عبر حساب Google باستخدام PKCE OAuth
 */
export function useGoogleSignIn(nextPath?: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const isSafeRelativeNext =
        typeof nextPath === "string" &&
        nextPath.startsWith("/") &&
        !nextPath.startsWith("//") &&
        !nextPath.startsWith("/\\");
      const targetNext = isSafeRelativeNext ? nextPath : "/dashboard";
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        targetNext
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
