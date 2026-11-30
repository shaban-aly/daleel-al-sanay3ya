"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { SiteLoading } from "@/components/ui";

export interface TabNavigationContextValue {
  isPending: boolean;
  pendingHref: string | null;
  navigate: (href: string, onBeforeNavigate?: () => void) => void;
}

const TabNavigationContext = createContext<TabNavigationContextValue>({
  isPending: false,
  pendingHref: null,
  navigate: () => {},
});

/**
 * مزوّد موحّد لحالة انتقال التبويبات والمسارات مع شاشة التحميل الموحدة
 */
export function TabNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const navigate = useCallback(
    (href: string, onBeforeNavigate?: () => void) => {
      onBeforeNavigate?.();
      setPendingHref(href);
      const isSameDashboard =
        typeof window !== "undefined" &&
        window.location.pathname === "/dashboard" &&
        href.startsWith("/dashboard");
      startTransition(() => {
        router.push(href, { scroll: !isSameDashboard });
      });
    },
    [router]
  );

  const value = useMemo<TabNavigationContextValue>(
    () => ({
      isPending,
      pendingHref: isPending ? pendingHref : null,
      navigate,
    }),
    [isPending, pendingHref, navigate]
  );

  return (
    <TabNavigationContext.Provider value={value}>
      {isPending && <SiteLoading fullScreen />}
      {children}
    </TabNavigationContext.Provider>
  );
}

export function useTabNavigation(): TabNavigationContextValue {
  return useContext(TabNavigationContext);
}
