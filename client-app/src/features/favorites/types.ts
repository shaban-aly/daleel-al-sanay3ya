import type { PublicTechnician } from "@/features/technicians/types";

export interface FavoritesState {
  favorites: string[];
  count: number;
  isReady: boolean;
}

export interface FavoriteButtonProps {
  technicianId: string;
  variant?: "card" | "profile";
  className?: string;
  onToggle?: (isFav: boolean) => void;
}

export interface FavoritesHeaderProps {
  count: number;
  onClear: () => void;
}

export interface FavoritesGridProps {
  favorites: string[];
  onPrune?: (activeIds: string[]) => void;
}

export interface FavoriteActionResult {
  success: boolean;
  data: PublicTechnician[];
  error?: string;
}

export type { PublicTechnician };
