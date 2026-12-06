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
  category_technician_title?: string | null;
  category_plural_title?: string | null;
  category_short_name?: string | null;
  avg_rating: number;
  reviews_count: number;
  category_slug?: string | null;
  is_verified: boolean;
  is_contact_overridden?: boolean;
}

export interface TechnicianCardProps {
  technician: PublicTechnician;
  categorySortOrder?: number;
  priority?: boolean;
}
