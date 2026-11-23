"use client";

import type { SearchSuggestion } from "../lib/search-engine";
import { SearchResultRow } from "./SearchResultRow";

export interface SearchResultsListProps {
  suggestions: SearchSuggestion[];
  query: string;
  activeIndex?: number;
  onSelect?: () => void;
}

export function SearchResultsList({
  suggestions,
  query,
  activeIndex = -1,
  onSelect,
}: SearchResultsListProps) {
  const groups = [
    {
      label: "التصنيفات",
      items: suggestions.filter((suggestion) => suggestion.kind === "category"),
    },
    {
      label: "المناطق",
      items: suggestions.filter((suggestion) => suggestion.kind === "area"),
    },
    {
      label: "الصنايعية",
      items: suggestions.filter((suggestion) => suggestion.kind === "craftsman"),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <ul className="flex flex-col gap-0.5">
      {groups.map((group) => (
        <li key={group.label}>
          <p className="px-3 pb-1 pt-2 text-xs font-bold text-muted-foreground">
            {group.label}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((suggestion) => (
              <li key={`${suggestion.kind}-${suggestion.href}`}>
                <SearchResultRow
                  suggestion={suggestion}
                  query={query}
                  active={suggestions[activeIndex] === suggestion}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
