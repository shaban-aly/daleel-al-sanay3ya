export type ContactMessageStatus = "new" | "read" | "replied" | "archived";

export type MessageTabType = "all" | ContactMessageStatus;

export interface ContactMessageItem {
  id: string;
  sender_name: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface MessageActionResult<T = unknown> {
  success: boolean;
  error?: string;
  data?: T;
}
