import { createServerClient } from "@/lib/supabase/server";
import type { ContactMessageItem } from "./types";

/**
 * جلب رسائل التواصل الواردة مرتبة من الأحدث للأقدم
 */
export async function fetchContactMessages(): Promise<ContactMessageItem[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("contact_messages")
    .select(
      "id, sender_name, phone, subject, message, status, admin_note, reviewed_by, reviewed_at, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    console.error("Error fetching contact messages:", error.message);
    return [];
  }

  return (data ?? []) as ContactMessageItem[];
}
