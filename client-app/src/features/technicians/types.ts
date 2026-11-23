export interface PublicTechnician {
  id: string;
  full_name: string;
  category_id: string;
  category_name: string;
  area_id: string;
  area_name: string;
  phone: string;
  whatsapp: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface TechnicianCardProps {
  technician: PublicTechnician;
  categorySortOrder?: number;
  priority?: boolean;
}
