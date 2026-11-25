import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * عميل Supabase للخادم خاص بجلسة العميل الاختيارية فقط في client-app
 * يستخدم حصراً داخل /auth/* و /complete-profile و /account و actions المصادقة والتقييمات
 * ممنوع استخدامه في صفحات الدليل العام أو layout.tsx لضمان كاش ISR
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        name: "sb-client-auth",
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // قد يُستدعى من Server Component حيث تعديل الكوكيز متروك للـ proxy
          }
        },
      },
    }
  );
}
