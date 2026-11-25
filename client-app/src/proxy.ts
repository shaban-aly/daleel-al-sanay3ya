import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { resolveSafePostAuthPath } from "@/features/client-auth/sync-profile";

const PROTECTED_PATHS = ["/account", "/complete-profile"];
const AUTH_GUEST_PATHS = ["/login", "/forgot-password"];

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
  return redirectResponse;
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
    return supabaseResponse;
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
    return supabaseResponse;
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
    const { data: profile } = await supabase
      .from("client_profiles")
      .select("profile_completed, is_banned, is_deleted")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile?.is_banned || profile?.is_deleted) {
      await supabase.auth.signOut({ scope: "local" });
      if (pathname === "/login" && request.nextUrl.searchParams.get("error")) {
        return supabaseResponse;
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

  return supabaseResponse;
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
