import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "production") {
      return applyNoCacheHeaders(
        new NextResponse("Service Unavailable", { status: 503 })
      );
    }
    // إذا لم يتم تهيئة متغيرات البيئة، تخطي لتجنب تعطل التطبيق أثناء الإعداد المحلي
    return applyNoCacheHeaders(supabaseResponse);
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: {
      name: "sb-admin-auth",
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

  // تحديث الجلسة والتحقق من المستخدم الحالي (تجنب getSession للأمان)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = request.nextUrl.pathname === "/login";

  // أ) إذا لم تكن هناك جلسة مستخدم مسجل
  if (!user) {
    if (!isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      const redirectResponse = NextResponse.redirect(url);
      copyCookies(supabaseResponse, redirectResponse);
      return applyNoCacheHeaders(redirectResponse);
    }
    return applyNoCacheHeaders(supabaseResponse);
  }

  // التحقق من صلاحية الأدمن عبر دالة الـ RPC الموحدة is_admin
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  const hasAdminAccess = !adminError && Boolean(isAdmin);

  if (!hasAdminAccess) {
    // ليس أدمن: تسجيل الخروج فوراً وإعادة التوجيه إلى صفحة تسجيل الدخول مع رسالة خطأ
    await supabase.auth.signOut({ scope: "local" });
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("error", "unauthorized");
    const redirectResponse = NextResponse.redirect(url);
    copyCookies(supabaseResponse, redirectResponse);
    return applyNoCacheHeaders(redirectResponse);
  }

  // ج) إذا كان المستخدم مسجل دخول بالفعل وهو أدمن وحاول زيارة /login، يتم توجيهه إلى /
  if (isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    const redirectResponse = NextResponse.redirect(url);
    copyCookies(supabaseResponse, redirectResponse);
    return applyNoCacheHeaders(redirectResponse);
  }

  return applyNoCacheHeaders(supabaseResponse);
}

/**
 * تطبيق ترويسات منع التخزين المؤقت على ردود لوحة الإدارة الحساسة
 */
function applyNoCacheHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

/**
 * نسخ الـ cookies من رد supabaseResponse إلى رد التوجيه redirectResponse
 */
function copyCookies(fromResponse: NextResponse, toResponse: NextResponse) {
  fromResponse.cookies.getAll().forEach((cookie) => {
    toResponse.cookies.set(cookie);
  });
}

export const config = {
  matcher: [
    /*
     * المطابقة على كل المسارات ما عدا:
     * - _next/static (ملفات Next الثابتة)
     * - _next/image (تحسين الصور)
     * - favicon.ico (أيقونة الموقع)
     * - الصور الثابتة (.svg, .png, .jpg, .jpeg, .gif, .webp)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
