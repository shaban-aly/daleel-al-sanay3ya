export interface OnboardingCategoryOption {
  id: string;
  name: string;
  slug: string;
  technician_title: string | null;
  sort_order: number;
}

export interface OnboardingAreaOption {
  id: string;
  name: string;
}

export interface OnboardingFormOptions {
  categories: OnboardingCategoryOption[];
  areas: OnboardingAreaOption[];
}

export interface OnboardingActionState {
  error?: string;
  fieldErrors?: {
    fullName?: string;
    categoryId?: string;
    areaId?: string;
    phone?: string;
    whatsapp?: string;
    bio?: string;
    avatar?: string;
    idCard?: string;
  };
}
