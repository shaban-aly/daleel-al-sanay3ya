export interface TechnicianActionResult<T = unknown> {
  success: boolean;
  error?: string;
  data?: T;
}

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
