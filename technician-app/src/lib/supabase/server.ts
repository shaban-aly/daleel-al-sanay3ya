import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * عميل Supabase للخادم خاص ببوابة الصنايعية (technician-app)
 * معزول بكوكي مستقل (sb-tech-auth) عن تطبيقي العميل والإدارة
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        name: "sb-tech-auth",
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
            // قد يُستدعى من Server Component حيث تحديث الكوكيز متروك للـ proxy
          }
        },
      },
    }
  );
}
