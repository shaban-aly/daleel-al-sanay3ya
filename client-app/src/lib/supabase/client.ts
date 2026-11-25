import { createBrowserClient } from "@supabase/ssr";

/**
 * عميل Supabase للمتصفح خاص بتطبيق العملاء (client-app)
 * معزول بكوكي مستقل (sb-client-auth) لمنع تصادم الجلسات على localhost
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        name: "sb-client-auth",
      },
    }
  );
}
