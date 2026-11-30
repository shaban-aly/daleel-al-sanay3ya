"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Loader2 } from "lucide-react";
import { useSearchModal } from "../hooks/useSearchModal";
import { useSearch } from "../hooks/useSearch";
import { useSearchData } from "../hooks/useSearchData";
import { useRecentSearches } from "../hooks/useRecentSearches";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { SearchResultsList } from "./SearchResultsList";
import { SearchEmptyState } from "./SearchEmptyState";
import { type QuickCategory } from "./QuickCategoriesChips";
import { SearchRecentSection } from "./SearchRecentSection";

const QUICK_CATEGORIES: QuickCategory[] = [
  { slug: "plumbing", name: "سباكة", sortOrder: 1 },
  { slug: "electrical", name: "كهرباء", sortOrder: 2 },
  { slug: "hvac", name: "تكييف", sortOrder: 3 },
  { slug: "carpentry", name: "نجارة", sortOrder: 4 },
  { slug: "painting", name: "نقاشة", sortOrder: 5 },
  { slug: "aluminum", name: "ألوميتال", sortOrder: 6 },
];

export function SearchModal() {
  const router = useRouter();
  const { isOpen, initialQuery, closeSearch } = useSearchModal();
  const { searches, addSearch, removeSearch, clearSearches } = useRecentSearches();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { suggestions, loading } = useSearch(isOpen ? query : "", isOpen);
  const { data: searchData } = useSearchData(isOpen);

  const quickCategories: QuickCategory[] =
    searchData?.categories && searchData.categories.length > 0
      ? searchData.categories.slice(0, 6).map((cat) => ({
          slug: cat.slug,
          name: cat.name,
          sortOrder: cat.sort_order,
        }))
      : QUICK_CATEGORIES;

  useBodyScrollLock(isOpen);
  useFocusTrap(containerRef, isOpen, {
    initialFocusRef: inputRef,
    onClose: closeSearch,
  });

  const [prevOpen, setPrevOpen] = useState({ isOpen, initialQuery });
  if (prevOpen.isOpen !== isOpen || prevOpen.initialQuery !== initialQuery) {
    setPrevOpen({ isOpen, initialQuery });
    setQuery(isOpen ? initialQuery || "" : "");
    setActiveIndex(-1);
  }

  if (!isOpen) return null;

  function submit(targetQuery?: string) {
    const q = (targetQuery ?? query).trim();
    if (!q) return;
    addSearch(q);
    closeSearch();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      const picked = suggestions[activeIndex];
      addSearch(picked.name);
      closeSearch();
      router.push(picked.href);
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:flex md:items-start md:justify-center md:pt-20"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearch();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-label="نافذة البحث السريع"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-popover focus:outline-none md:h-auto md:max-h-[85vh] md:w-full md:max-w-3xl md:rounded-2xl md:border md:border-border-strong md:shadow-2xl overflow-hidden"
      >
        {/* رأس النافذة مع حقل البحث */}
        <div className="flex items-center gap-2 border-b border-border-strong bg-popover px-4 py-3 md:rounded-t-2xl">
          <button
            type="button"
            onClick={closeSearch}
            aria-label="إغلاق البحث"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted-foreground/10 hover:text-foreground active:scale-95 cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>

          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />

            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(-1);
              }}
              onKeyDown={handleKeyDown}
              placeholder="ابحث عن صنايعي، تخصص، أو منطقة بالسويس..."
              aria-label="نص البحث"
              className="min-h-12 w-full rounded-full border border-border-strong bg-background py-2 pe-11 ps-12 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none shadow-xs"
            />

            {query.trim().length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(-1);
                }}
                aria-label="مسح النص"
                className="absolute end-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted-foreground/15 hover:text-foreground transition-colors cursor-pointer before:absolute before:-inset-1.5 before:content-['']"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute end-3.5 top-1/2 hidden -translate-y-1/2 rounded border border-border/80 bg-elevated px-1.5 py-0.5 font-mono text-xs text-muted-foreground md:inline-block">
                ESC
              </kbd>
            )}
          </form>
        </div>

        {/* محتوى النتائج والاقتراحات */}
        <div className="flex-1 overflow-y-auto px-4 py-4 w-full">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-accent" aria-hidden="true" />
              <span className="text-sm sm:text-base font-bold">جارٍ البحث...</span>
            </div>
          ) : query.trim().length >= 2 ? (
            suggestions.length > 0 ? (
              <div className="space-y-4">
                <SearchResultsList
                  suggestions={suggestions}
                  query={query}
                  activeIndex={activeIndex}
                  onSelect={() => {
                    addSearch(query.trim());
                    closeSearch();
                  }}
                />
                <button
                  type="button"
                  onClick={() => submit()}
                  className="flex w-full items-center justify-center min-h-11 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-on-accent transition-all hover:opacity-90 active:scale-[0.99] cursor-pointer shadow-xs"
                >
                  عرض كل نتائج البحث لـ «{query.trim()}»
                </button>
              </div>
            ) : (
              <SearchEmptyState
                query={query}
                quickCategories={quickCategories}
                onSubmit={submit}
                onClear={() => {
                  setQuery("");
                  setActiveIndex(-1);
                }}
                onSelectCategory={(name) => {
                  addSearch(name);
                  closeSearch();
                }}
                onClose={closeSearch}
              />
            )
          ) : (
            <SearchRecentSection
              searches={searches}
              quickCategories={quickCategories}
              onSelectSearch={(item) => {
                setQuery(item);
                submit(item);
              }}
              onRemoveSearch={removeSearch}
              onClearSearches={clearSearches}
              onSelectCategory={(name) => {
                addSearch(name);
                closeSearch();
              }}
            />
          )}
        </div>

        {/* شريط اختصارات لوحة المفاتيح في الديسكتوب */}
        <div className="hidden md:flex items-center justify-between border-t border-border-strong bg-elevated/60 px-4 py-2.5 text-xs text-muted-foreground select-none">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <kbd className="inline-flex h-5 items-center justify-center rounded border border-border/80 bg-background px-1.5 font-mono text-xs font-semibold text-foreground shadow-2xs">↑</kbd>
              <kbd className="inline-flex h-5 items-center justify-center rounded border border-border/80 bg-background px-1.5 font-mono text-xs font-semibold text-foreground shadow-2xs">↓</kbd>
              <span>للتنقل</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="inline-flex h-5 items-center justify-center rounded border border-border/80 bg-background px-1.5 font-mono text-xs font-semibold text-foreground shadow-2xs">↵</kbd>
              <span>للاختيار</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="inline-flex h-5 items-center justify-center rounded border border-border/80 bg-background px-1.5 font-mono text-xs font-semibold text-foreground shadow-2xs">ESC</kbd>
              <span>للإغلاق</span>
            </span>
          </div>
          <div className="text-xs text-muted-foreground font-medium">
            دليل صنايعية السويس
          </div>
        </div>
      </div>
    </div>
  );
}
