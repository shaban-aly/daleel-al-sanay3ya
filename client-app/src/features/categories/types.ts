export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  technician_title?: string | null;
  plural_title?: string | null;
  short_name?: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface CategoryWithCount extends Category {
  count: number;
}
