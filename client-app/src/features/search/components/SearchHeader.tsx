"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { buildSearchUrl } from "../utils";

interface SearchHeaderProps {
  initialQuery?: string;
  category?: string;
  area?: string;
  sort?: string;
  verifiedOnly?: boolean;
}

export function SearchHeader({
  initialQuery = "",
  category = "",
  area = "",
  sort = "",
  verifiedOnly = false,
}: SearchHeaderProps) {
  return (
    <div className="relative overflow-hidden border-b border-border bg-card/40 backdrop-blur-xs py-8 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 70% 50% at 50% -20%, color-mix(in srgb, var(--accent) 10%, transparent), transparent)",
        }}
      />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-black text-foreground sm:text-3xl lg:text-4xl">
          {initialQuery
            ? `نتائج البحث عن «${initialQuery}»`
            : "البحث في دليل صنايعية السويس"}
        </h1>
        <p className="mt-2 max-w-xl text-sm sm:text-base text-muted-foreground">
          {initialQuery
            ? "تصفح الصنايعية المتاحين المطابقين لبحثك، أو استخدم الفلاتر بالأسفل لتحديد التخصص والحي."
            : "ابحث بالاسم أو المهنة أو الحي، وتواصل مباشرة مع أمهر الصنايعية المعتمدين."}
        </p>

        {/* نموذج شريط البحث — إعادة ضبط المدخل تلقائياً عند تغير initialQuery عبر key */}
        <SearchHeaderForm
          key={initialQuery}
          initialQuery={initialQuery}
          category={category}
          area={area}
          sort={sort}
          verifiedOnly={verifiedOnly}
        />
      </div>
    </div>
  );
}

function SearchHeaderForm({
  initialQuery = "",
  category = "",
  area = "",
  sort = "",
  verifiedOnly = false,
}: SearchHeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      buildSearchUrl({ category, area, sort, verifiedOnly }, { q: query })
    );
  };

  const handleClear = () => {
    setQuery("");
    router.push(
      buildSearchUrl({ category, area, sort, verifiedOnly }, { q: "" })
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 flex w-full max-w-2xl items-center gap-2"
    >
      <div className="relative flex-1">
        <Search
          className="absolute start-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث باسم الصنايعي، التخصص (سباك، كهربائي...)، أو الحي..."
          className="w-full min-h-12 rounded-xl border border-border bg-background ps-11 pe-11 text-base sm:text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 shadow-xs transition-colors"
        />
        {query ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="مسح نص البحث"
            className="absolute end-1.5 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted-foreground/10 hover:text-foreground transition-colors cursor-pointer before:absolute before:-inset-1.5 before:content-['']"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <button
        type="submit"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-on-accent transition-all hover:opacity-90 active:scale-[0.99] shrink-0"
      >
        <span>بحث</span>
      </button>
    </form>
  );
}
