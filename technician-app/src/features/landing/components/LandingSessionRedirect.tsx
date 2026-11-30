"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTechSession } from "@/features/auth/hooks/useTechSession";

/**
 * تحويل تلقائي للصنايعي المسجل إلى لوحة التحكم في المتصفح دون المساس بكاش ISR للزوار
 */
export function LandingSessionRedirect() {
  const { isAuthenticated, isChecking } = useTechSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isPreviewMode = searchParams.get("preview") === "1";

  useEffect(() => {
    if (!isChecking && isAuthenticated && !isPreviewMode) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isChecking, isPreviewMode, router]);

  return null;
}
