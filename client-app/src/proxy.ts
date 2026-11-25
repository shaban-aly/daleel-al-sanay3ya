import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  resolveSafePostAuthPath,
  verifyClientExclusiveRole,
} from "@/features/client-auth/sync-profile";

const PROTECTED_PATHS = ["/account", "/complete-profile"];
const AUTH_GUEST_PATHS = ["/login", "/forgot-password"];

function applyNoCacheHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

function redirectWithCookies(
  url: URL,
  sourceResponse: NextResponse
): NextResponse {
  const redirectResponse = NextResponse.redirect(url);
  copyCookies(sourceResponse, redirectResponse);
  return applyNoCacheHeaders(redirectResponse);
}

/**
 * Proxy لحماية مسارات حساب العميل الاختيارية (/account, /complete-profile, /reset-password)
 * ومنع المستخدم المسجل المؤكد من رؤية /login و /forgot-password
 * دون المساس بمسارات الدليل العام المخبأة بالـ ISR
 */
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return applyNoCacheHeaders(supabaseResponse);
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: {
      name: "sb-client-auth",
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
  const isAuthGuest = AUTH_GUEST_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (user && !user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    if (isProtected) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "unconfirmed");
      return redirectWithCookies(loginUrl, supabaseResponse);
    }
    return applyNoCacheHeaders(supabaseResponse);
  }

  if (user && Boolean(user.email_confirmed_at)) {
    const roleCheck = await verifyClientExclusiveRole(supabase);
    if (!roleCheck.allowed) {
      await supabase.auth.signOut({ scope: "local" });
      const expectedError = roleCheck.blockedRole
        ? `wrong_role_${roleCheck.blockedRole}`
        : "auth_failed";
      if (
        pathname === "/login" &&
        request.nextUrl.searchParams.get("error") === expectedError
      ) {
        return applyNoCacheHeaders(supabaseResponse);
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", expectedError);
      return redirectWithCookies(loginUrl, supabaseResponse);
    }
  }

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    const nextPath = `${pathname}${request.nextUrl.search}`;
    loginUrl.searchParams.set("next", nextPath);
    return redirectWithCookies(loginUrl, supabaseResponse);
  }

  if (isAuthGuest && user && Boolean(user.email_confirmed_at)) {
    const { data: profile, error: profileError } = await supabase
      .from("client_profiles")
      .select("profile_completed, is_banned, is_deleted")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      if (
        pathname === "/login" &&
        request.nextUrl.searchParams.get("error") === "auth_failed"
      ) {
        return applyNoCacheHeaders(supabaseResponse);
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "auth_failed");
      return redirectWithCookies(loginUrl, supabaseResponse);
    }

    if (profile?.is_banned || profile?.is_deleted) {
      await supabase.auth.signOut({ scope: "local" });
      if (pathname === "/login" && request.nextUrl.searchParams.get("error")) {
        return applyNoCacheHeaders(supabaseResponse);
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "restricted");
      return redirectWithCookies(loginUrl, supabaseResponse);
    }

    const rawNext = request.nextUrl.searchParams.get("next");

    if (!profile?.profile_completed) {
      const completeUrl = request.nextUrl.clone();
      completeUrl.pathname = "/complete-profile";
      completeUrl.search = "";
      const validNext = resolveSafePostAuthPath(rawNext, "");
      if (validNext) {
        completeUrl.searchParams.set("next", validNext);
      }
      return redirectWithCookies(completeUrl, supabaseResponse);
    }

    if (pathname === "/forgot-password") {
      const accountUrl = request.nextUrl.clone();
      accountUrl.pathname = "/account";
      accountUrl.search = "";
      return redirectWithCookies(accountUrl, supabaseResponse);
    }

    const targetPath = resolveSafePostAuthPath(rawNext, "/account");
    const targetUrl = new URL(targetPath, request.url);
    return redirectWithCookies(targetUrl, supabaseResponse);
  }

  return applyNoCacheHeaders(supabaseResponse);
}

export const config = {
  matcher: [
    "/account/:path*",
    "/complete-profile",
    "/reset-password",
    "/login",
    "/forgot-password",
  ],
};
