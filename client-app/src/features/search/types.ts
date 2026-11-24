import type { PublicTechnician } from "@/features/technicians/types";

export interface SearchCategoryItem {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export interface SearchAreaItem {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export interface SearchFiltersData {
  categories: SearchCategoryItem[];
  areas: SearchAreaItem[];
}

export interface SearchTechniciansOptions {
  query?: string;
  category?: string;
  area?: string;
  sort?: string;
  limit?: number;
}

export type {
  SearchResultKind,
  SearchSuggestion,
  SearchHighlightPart,
  SearchData,
} from "./lib/search-engine";

