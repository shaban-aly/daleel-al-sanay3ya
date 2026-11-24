import { createClient } from "@supabase/supabase-js";

/**
 * إنشاء عميل Supabase عام فائق السرعة وخالٍ تماماً من الكوكيز أو الجلسات (No Cookies / Stateless)
 * مخصص حصرياً لتطبيق الدليل العام (client-app) لضمان التوليد الساكن وكاش ISR بنسبة 100%.
 */
export function createPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * نسخة عامة وموحدة لاستخدامها في الاستعلامات المتكررة دون إعادة إنشاء العميل
 */
export const publicClient = createPublicClient();
