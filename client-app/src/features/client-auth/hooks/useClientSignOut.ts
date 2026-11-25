"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export const CLIENT_AUTH_CHANGED_EVENT = "client-auth-changed";

/**
 * Hook لتسجيل خروج العميل مع مزامنة فورية لـ client components ومسح كوكيز الخادم
 */
export function useClientSignOut() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const signOut = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: "local" });
      window.dispatchEvent(new Event(CLIENT_AUTH_CHANGED_EVENT));

      await fetch("/auth/signout", {
        method: "POST",
        credentials: "same-origin",
      }).catch(() => undefined);

      router.replace("/");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, router]);

  return { signOut, isLoading };
}
