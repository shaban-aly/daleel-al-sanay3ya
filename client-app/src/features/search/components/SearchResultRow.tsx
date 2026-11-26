"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ShieldCheck, Wrench } from "lucide-react";
import { highlightQuery, type SearchSuggestion } from "../lib/search-engine";
import { getCategoryIcon } from "@/features/categories/utils";
import { getCategoryColorVar } from "@/lib/utils";

export interface SearchResultRowProps {
  suggestion: SearchSuggestion;
  query?: string;
  active?: boolean;
  onSelect?: () => void;
}

export function SearchResultRow({
  suggestion,
  query = "",
  active = false,
  onSelect,
}: SearchResultRowProps) {
  const [imageError, setImageError] = useState(false);
  const nameParts = highlightQuery(suggestion.name, query);

  return (
    <Link
      href={suggestion.href}
      onClick={onSelect}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
        active
          ? "bg-accent/15 text-foreground ring-1 ring-accent/30"
          : "text-foreground hover:bg-card"
      }`}
    >
      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg">
        {suggestion.kind === "craftsman" ? (
          suggestion.image && !imageError ? (
            <Image
              src={suggestion.image}
              alt={suggestion.name}
              width={36}
              height={36}
              unoptimized
              onError={() => setImageError(true)}
              className="size-full object-cover rounded-lg"
            />
          ) : (
            <span className="flex size-full items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Wrench className="size-4" aria-hidden="true" />
            </span>
          )
        ) : suggestion.kind === "category" ? (
          (() => {
            const Icon = getCategoryIcon(suggestion.icon, undefined, suggestion.name);
            const colorVar = getCategoryColorVar(suggestion.sort_order ?? 0);
            return (
              <span
                className="flex size-full items-center justify-center rounded-lg shadow-2xs"
                style={{
                  backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
                  color: `var(${colorVar})`,
                }}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
            );
          })()
        ) : (
          <span className="flex size-full items-center justify-center rounded-lg bg-accent/10 text-accent">
            <MapPin className="size-4" aria-hidden="true" />
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm sm:text-base font-bold">
            {nameParts.map((part, index) => (
              <span
                key={index}
                className={part.isMatch ? "text-accent underline font-extrabold decoration-accent/60 underline-offset-4" : undefined}
              >
                {part.text}
              </span>
            ))}
          </span>
          {suggestion.verified === true && (
            <span title="حساب موثق" className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
              <ShieldCheck className="size-3" aria-hidden="true" />
            </span>
          )}
        </span>
        <span className="block truncate text-xs sm:text-sm text-muted-foreground">
          {suggestion.subtitle}
        </span>
      </span>
    </Link>
  );
}
