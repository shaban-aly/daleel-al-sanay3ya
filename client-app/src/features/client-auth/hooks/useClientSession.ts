"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { verifyClientExclusiveRole } from "../sync-profile";
import { CLIENT_AUTH_CHANGED_EVENT } from "./useClientSignOut";

const AUTH_BOUNDARY_PREFIXES = [
  "/login",
  "/complete-profile",
  "/reset-password",
  "/forgot-password",
  "/account",
  "/auth",
];

function isAuthBoundaryPath(path: string | null): boolean {
  if (!path) return false;
  return AUTH_BOUNDARY_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

export interface ClientSessionSummary {
  user: User | null;
  fullName: string | null;
  profileCompleted: boolean;
  isBanned: boolean;
  isDeleted: boolean;
  isLoading: boolean;
}

export interface ClientSessionContextValue extends ClientSessionSummary {
  refresh: () => Promise<void>;
}

const EMPTY_SESSION: ClientSessionSummary = {
  user: null,
  fullName: null,
  profileCompleted: false,
  isBanned: false,
  isDeleted: false,
  isLoading: false,
};

export const ClientSessionContext =
  createContext<ClientSessionContextValue | null>(null);

/**
 * مزوّد حالة جلسة العميل على مستوى التطبيق عبر Context واحد
 * يقطع المسار فوراً للزوار عند غياب الجلسة المحلية (0 استعلامات شبكة)
 * مع مزامنة تلقائية فقط عند عبور حدود مسارات المصادقة والحساب.
 */
export function useProvideClientSession(): ClientSessionContextValue {
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(pathname);
  const requestIdRef = useRef(0);
  const [state, setState] = useState<ClientSessionSummary>({
    ...EMPTY_SESSION,
    isLoading: true,
  });

  const loadSession = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (requestId !== requestIdRef.current) return;

      if (!session) {
        setState(EMPTY_SESSION);
        return;
      }

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (requestId !== requestIdRef.current) return;

      if (error || !user || !user.email_confirmed_at) {
        setState(EMPTY_SESSION);
        return;
      }

      const roleCheck = await verifyClientExclusiveRole(supabase);
      if (requestId !== requestIdRef.current) return;

      if (!roleCheck.allowed) {
        if (roleCheck.blockedRole) {
          await supabase.auth.signOut({ scope: "local" });
        }
        if (requestId !== requestIdRef.current) return;
        setState(EMPTY_SESSION);
        return;
      }

      const { data: profile } = await supabase
        .from("client_profiles")
        .select("full_name, profile_completed, is_banned, is_deleted")
        .eq("user_id", user.id)
        .maybeSingle();

      if (requestId !== requestIdRef.current) return;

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
      if (requestId !== requestIdRef.current) return;
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const timer = window.setTimeout(() => {
      void loadSession();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        requestIdRef.current += 1;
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
      window.clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener(CLIENT_AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [loadSession]);

  useEffect(() => {
    const prevPathname = prevPathnameRef.current;
    if (pathname === prevPathname) return;
    prevPathnameRef.current = pathname;

    if (isAuthBoundaryPath(prevPathname) || isAuthBoundaryPath(pathname)) {
      void loadSession();
    }
  }, [pathname, loadSession]);

  return {
    ...state,
    refresh: loadSession,
  };
}

/**
 * قراءة ملخص جلسة العميل المشترك من ClientSessionProvider
 */
export function useClientSession(): ClientSessionContextValue {
  const ctx = useContext(ClientSessionContext);
  if (!ctx) {
    return {
      ...EMPTY_SESSION,
      refresh: async () => undefined,
    };
  }
  return ctx;
}
