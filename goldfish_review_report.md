# Goldfish Annotated Review Report (Round 3: client-app Phase 5)

**Target:** `design_draft.md` (Section 4.2 Lines 87–96, Architectural Layout Lines 287–320, Phase 5 Lines 611–672, & Cross-References Lines 206, 254–255)  
**Standard:** `implementation-readiness-standard.md`, `feature-spec-standard.md`, `zoom-out-standard.md`, and `AGENTS.md`  
**Reviewers:**
- `egm-implementation-readiness` (Pragmatic Tech Lead)
- `egm-codebase-details` (Pedantic Quality Auditor)
- `egm-design` (Hostile Design Critic)
- `egm-zoom-out` (Skeptical Architect)  
**Status:** Resolved (Round 3 Fixes Approved by User & Applied to `design_draft.md`)

---

## Executive Summary & Reviewer Convergence

Round 3 verified that the core `public.ts` and `lib/cache/` architecture fixes from Round 2 were properly integrated, and `egm-zoom-out` reported **0 Blockers**. However, the remaining three reviewers flagged discrepancies introduced during Round 2 edits (inaccurate claims about `<Suspense>`, `generateStaticParams`, `next.config.ts`, and `LIMIT 20` / `seenIds` vs actual `Pagination`), omitted existing modules (`features/about/`, `features/legal/`), and missing cross-app cache invalidation specs:

1. **Query Symbols & Pagination Model Drift (Blocker - 3/4 Reviewers):** The draft cites `getRelatedTechnicians`, `searchTechnicians`, `LIMIT 20` with `seenIds`, and `SearchEmptyState` for `/search`, whereas the actual codebase exports `getRelatedPublicTechnicians`, `getPublicTechniciansCount`, `searchPublicTechnicians`, fetches up to `limit = 100` with client-side `<Pagination PAGE_SIZE={12}>`, and renders an inline empty state in `SearchResults.tsx`.
2. **Page Directives & Rendering Claims (Blocker - 3/4 Reviewers):** The draft inaccurately states `page.tsx` and `categories/[slug]/page.tsx` wrap content in `<Suspense>` and export `generateStaticParams`, and claims "100% static generation", whereas `/search` and `/api/search-data` use `export const dynamic = "force-dynamic"` with `cachedQuery` at the data layer.
3. **Config, Dependencies & CSS Token Drift (Blocker - 2/4 Reviewers):** `next.config.ts` uses `images: { unoptimized: true }` (disabling Next.js WebP/AVIF optimization), and `package.json` includes `@radix-ui/*`, `@supabase/ssr`, and `@tailwindcss/turbopack`.
4. **Omitted Existing Features & Files (Blocker/Major - 2/4 Reviewers):** `src/features/about/`, `src/features/legal/`, and active files (`TechnicianHeroImage.tsx`, `search/utils.ts`, `favorites/lib/storage.ts`, `useFocusTrap.ts`, `useLocalStorageStore.ts`, etc.) are omitted.
5. **Cross-App Cache Invalidation Producers & `/api/revalidate` Hardening (Blocker - egm-design):** `admin-app` (`revalidateClientTags` in `taxonomy`, `technicians`, `subscriptions`) and `technician-app` profile updates (`updateProfileDetails`) lack explicit invalidation wiring in the draft; `/api/revalidate` needs its 30-tag cap, `Buffer.byteLength` check, and `revalidateTag(validTag, "max")` semantics documented; and `public.ts` needs explicit `ANON_KEY`-only enforcement.
6. **Unbounded `/api/search-data` & Alternatives Evaluation (Blocker/Major - egm-design):** Modal search dataset lacks documented column projection, `cachedQuery` wrapping, row limits, and `Alternatives Considered` comparison against server DB search.
7. **Cross-Section Drift & Mobile UX / Verification Plan Hardening (Major/Nit):** Line 206 Mermaid still references `features/directory/`; Lines 254–255 omit the `client-app` `createPublicClient` rule; `ScrollToTopButton` needs positioning rules on `/technicians/[id]`; `Header.tsx` actions description needs alignment; Phase 5 Verification Plan needs `/api/revalidate` security tests, `AGENTS.md` Pre-Delivery Gate checks, and `48px` (`min-h-12`) button targets; and duplicate task number `55.` must be fixed.

---

## Prioritized Findings & AI Suggestions

### Finding 1 [egm-codebase-details + egm-implementation-readiness + egm-zoom-out + egm-design] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L308](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L308), [L615](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L615), [L639](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L639), [L642](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L642), [L668](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L668)
* **Discrepancy Description:** The draft cites non-existent symbol names (`getRelatedTechnicians`, `searchTechnicians`) and specifies `LIMIT 20` batching with `seenIds` deduplication, while the codebase implements `getRelatedPublicTechnicians`, `getPublicTechniciansCount`, `searchPublicTechnicians`, `limit = 100` server queries with client-side `<Pagination PAGE_SIZE={12}>` (`CategoryTechniciansView.tsx`, `SearchResults.tsx`), and an inline empty state in `SearchResults.tsx`. Also, list queries should specify deterministic ordering (`ORDER BY created_at DESC, id DESC`).
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Align all symbol names and document the actual implemented pagination model (`limit = 100` + `<Pagination PAGE_SIZE={12}>`, noting `ITEMS_PER_PAGE = 20` in `constants.ts` and `getHomeFeaturedTechnicians(limit = 6)`), and correct the empty state test target.

---

### Finding 2 [egm-codebase-details + egm-implementation-readiness + egm-zoom-out] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L96](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L96), [L290](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L290), [L293](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L293), [L652](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L652), [L654](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L654), [L664](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L664)
* **Discrepancy Description:** Inaccurate claims that `page.tsx` uses `<Suspense fallback={<SiteLoading />}>`, `categories/[slug]/page.tsx` uses `<Suspense>` and `generateStaticParams`, and that `client-app` achieves "100% static generation". In reality, `search/page.tsx` and `api/search-data/route.ts` declare `export const dynamic = "force-dynamic"`, `categories/[slug]/page.tsx` reads `await searchParams` dynamically, and ISR (`cachedQuery`) operates at the Supabase query layer.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Remove false `<Suspense>`/`generateStaticParams` claims on routes that don't use them, and accurately document per-route rendering modes (static/ISR for `/`, `/categories`, `(legal)/*`; dynamic routes with `cachedQuery` data layer for `/search`, `/categories/[slug]`, `/api/search-data`).

---

### Finding 3 [egm-codebase-details + egm-implementation-readiness] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L612-L614](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L612-L614)
* **Discrepancy Description:** `package.json` omits `@radix-ui/*`, `@supabase/ssr`, and `@tailwindcss/turbopack`; `next.config.ts` claims WebP/AVIF optimization whereas actual code sets `images: { unoptimized: true }` with `allowedDevOrigins` and `turbopack.rules`; `globals.css` omits `shadcn/ui` CSS token bridge variables and `.custom-scrollbar`.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Update Items 40–42 to match the exact configuration files in `client-app/`.

---

### Finding 4 [egm-implementation-readiness + egm-codebase-details] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L296-L320](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L296-L320), [L630-L658](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L630-L658)
* **Discrepancy Description:** Omission of `src/features/about/`, `src/features/legal/`, and active files (`TechnicianHeroImage.tsx`, `search/utils.ts`, `SearchEmptyState.tsx`, `SearchRecentSection.tsx`, `favorites/lib/storage.ts`, `FavoritesEmptyState.tsx`, `HeaderFavoriteLink.tsx`, `home/types.ts`, `categories/types.ts`, `lib/hooks/useFocusTrap.ts`, `lib/hooks/useLocalStorageStore.ts`, barrel `index.ts`).
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Add `features/about/`, `features/legal/`, and all active module files to the architectural layout and Phase 5 task list, while keeping task grouping clean (Tasks 40–54).

---

### Finding 5 [egm-design + egm-implementation-readiness] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L87-L96](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L87-L96), [L618-L625](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L618-L625)
* **Discrepancy Description:** Missing cross-app cache invalidation producer tasks (`revalidateClientTags` in `admin-app` and `technician-app` profile updates), incomplete `/api/revalidate` contract (30-tag cap, `Buffer.byteLength` check, `revalidateTag(validTag, "max")`, HTTP codes), missing `NEXT_PUBLIC_SUPABASE_ANON_KEY`-only constraint in `public.ts`, and undocumented 24h (`86400s`) wall-clock expiry window for `subscription_ends_at > now()`.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Add the cross-app invalidation task, document `/api/revalidate` HTTP/security contract and `ANON_KEY`-only enforcement, and document the 24h TTL / 2MB `unstable_cache` limits in Section 4 & Risks.

---

### Finding 6 [egm-design] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L87-L96](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L87-L96), [L625](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L625), [L641-L645](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L641-L645)
* **Discrepancy Description:** `/api/search-data` and `search-engine.ts` lack documented column projection, `cachedQuery` wrapping, row cap boundaries, and an `Alternatives Considered` evaluation (Client Modal Index vs Server DB Search).
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Document `getSearchModalData` column projection, `cachedQuery` tags, and add the search strategy evaluation to Section 4 (Alternatives Considered).

---

### Finding 7 [egm-design + egm-codebase-details + egm-implementation-readiness] - Severity: Major
* **Affected Scope:** [design_draft.md#L206](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L206), [L254-L255](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L254-L255), [L628-L629](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L628-L629), [L646-L649](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L646-L649)
* **Discrepancy Description:**
  - Line 206 Mermaid diagram still shows `features/directory/`.
  - Lines 254–255 omit the `client-app` `createPublicClient` / `cachedQuery` / `/api/revalidate` exception.
  - `favorites/actions.ts` lacks documented `localStorage` key, `useSyncExternalStore` sync, and UUID/max-100 ID cap justification.
  - `Header.tsx` description claims a favorites button in actions whereas `/favorites` is rendered in desktop `NavLinks` (`HeaderFavoriteLink` is not mounted in actions).
  - `ScrollToTopButton` positioning rule relative to `StickyProfileBar` / `MobileBottomNav` is missing.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Synchronize Lines 206, 254–255, and Phase 5 items with exact codebase architecture and mobile layout rules.

---

### Finding 8 [egm-design + egm-implementation-readiness] - Severity: Major
* **Affected Scope:** [design_draft.md#L662-L672](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L662-L672)
* **Discrepancy Description:** Phase 5 Verification Plan lacks `/api/revalidate` security tests (500 Fail-Closed, 401 invalid secret, 400 `>30` tags, decoded Arabic tags), `AGENTS.md` Gate checks (zero `SELECT *`, zero raw Tailwind colors, `<= 300` lines per `.tsx`), and cites `44px` tap target instead of `DESIGN.md`'s `48px` (`min-h-12`). Also `nested <main>` in `search/page.tsx` and `(legal)/about/page.tsx` inside `layout.tsx`'s `<main>` should be flagged for cleanup.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Expand Phase 5 Verification Plan to cover all security, gate, and accessibility checks accurately.

---

### Finding 9 [egm-codebase-details + egm-implementation-readiness] - Severity: Nit
* **Affected Scope:** [design_draft.md#L96](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L96), [L650](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L650), [L676](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L676)
* **Discrepancy Description:** Line 96 implies all reads come exclusively from `public_technicians` (while taxonomy reads `categories` and `areas` with `is_active = true`); and task number `55.` is duplicated across Group 5 and Group 6.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Clarify "technician reads exclusively from `public_technicians`" and renumber Group 5 tasks cleanly (`40.`–`54.`) so Group 6 starts cleanly at `55.`.
