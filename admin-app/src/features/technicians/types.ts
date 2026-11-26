import type { ActionResult } from "@/lib/actions";

export type TechnicianActionResult<T = void> = ActionResult<T>;

export interface CreateAdminTechnicianInput {
  fullName: string;
  categoryId: string;
  areaId: string;
  phone: string;
  whatsapp: string;
  bio?: string;
  avatarUrl?: string;
  subscriptionDays?: number;
}
