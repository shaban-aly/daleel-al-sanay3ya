import { getCachedAdminAccess } from "@/features/auth/queries";
import type { ContactMessageItem } from "./types";

/**
 * جلب رسائل التواصل الواردة مرتبة من الأحدث للأقدم
 */
export async function fetchContactMessages(): Promise<ContactMessageItem[]> {
  const access = await getCachedAdminAccess();
  if (!access.ok) {
    return [];
  }

  const { data, error } = await access.supabase
    .from("contact_messages")
    .select(
      "id, sender_name, phone, subject, message, status, admin_note, reviewed_by, reviewed_at, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(500);

  if (error) {
    console.error("Error fetching contact messages:", error.message);
    return [];
  }

  return (data ?? []) as ContactMessageItem[];
}
