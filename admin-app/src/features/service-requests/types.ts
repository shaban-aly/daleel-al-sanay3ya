import type { ActionResult } from "@/lib/actions";

export type ServiceRequestStatus =
  | "new"
  | "in_progress"
  | "completed"
  | "cancelled";

export type ServiceRequestTabType = "all" | ServiceRequestStatus;

export type PreferredTimeOption = "today" | "tomorrow" | "asap";

export interface ServiceRequestItem {
  id: string;
  reference_code: string;
  client_name: string;
  client_phone: string;
  category_id: string | null;
  category_name: string | null;
  custom_category: string | null;
  area_id: string | null;
  area_name: string | null;
  description: string | null;
  preferred_time: PreferredTimeOption;
  status: ServiceRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ServiceRequestActionResult<T = unknown> = ActionResult<T>;
