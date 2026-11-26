# Goldfish Annotated Review Report (Round 1: `client-app` Data Fetching & Submission)

**Target:** `design_draft.md` (Lines 1–949 — focusing on `client-app` data fetching & submission across all features, `/api/*`, `/auth/*`, `proxy.ts`, `lib/supabase/*`, `lib/cache/*`, and DB/RLS/Trigger contracts)  
**Standard:** `feature-spec-standard.md`, `implementation-readiness-standard.md`, `zoom-out-standard.md`, and `AGENTS.md`  
**Reviewers (All 4 Completed):**
- `egm-design` (Hostile Design Critic) — `completed`
- `egm-codebase-details` (Pedantic Technical Quality Auditor) — `completed`
- `egm-implementation-readiness` (Pragmatic Tech Lead) — `completed`
- `egm-zoom-out` (Skeptical Architect) — `completed`  
**Status:** resolved (All 12 Issues Fixed in Code, Migration `012_client_data_layer_hardening.sql`, `docs/SCHEMA.sql`, `AGENTS.md`, `docs/CACHING.md`, and `design_draft.md`)

---

## Executive Summary

All 4 Goldfish reviewers independently flagged severe specification-to-codebase drift and architectural/security gaps in `client-app`'s data-fetching and data-submission layer across `design_draft.md`, `AGENTS.md`, `docs/CACHING.md`, and `supabase/migrations/005–010`:

1. **Undocumented `client-app/src/proxy.ts` & Double Auth Round-Trips (Blocker — 4/4 Reviewers):** `design_draft.md` (L120) rejects `proxy.ts` and omits it completely, while `client-app/src/proxy.ts` actively intercepts `/account/:path*`, `/complete-profile`, `/reset-password`, `/login`, and `/forgot-password`, repeating the same auth/role/profile queries later re-run by `getCurrentClientProfile()` and calling `signOut` on transient RPC errors.
2. **24h Cache Poisoning & Unbounded `unstable_cache` Keys (Blocker — 3/4 Reviewers):** Public query modules (`home`, `categories`, `technicians`, `search`, `reviews`) catch DB errors inside `cachedQuery` and return `[]`/`null`/`0` (caching transient outages for 24h, contrary to `docs/CACHING.md` L158 and `favorites/queries.ts` L40). Meanwhile `search`/`categories`/`favorites` pass arbitrary/unvalidated inputs into `unstable_cache` keys and `.ilike`/`.or` filters.
3. **`client-auth` & `reviews` Symbol/Structure Drift (Blocker — 3/4 Reviewers):** `client-auth/actions.ts` does not exist (split into `auth-actions.ts`, `profile-actions.ts`, `recovery-actions.ts`, `sync-profile.ts`, `email-validation.ts`, `action-helpers.ts`), `getPublicTechnicianReviews` does not exist (`fetchTechnicianReviews`), `/auth/signout/route.ts` and `useMyTechnicianReview.ts` are omitted, and the `?next=` regex `/^\/[^/\\]/` in L925 rejects `"/"`.
4. **Granular Cache Tag Drift & Spoofable `categorySlug` (Blocker — 4/4 Reviewers):** `design_draft.md` L788 contradicts L646/L920 on `getSearchModalData` tags; `fetchCategoriesWithCounts`, `fetchCategoryAvailableAreas`, and `fetchRelatedPublicTechnicians` lack granular tags; `reviews/actions.ts` trusts client-supplied `categorySlug` without verifying against DB; and missing `category_slug` in `public_technicians` causes 3x redundant `categories` queries.
5. **Omitted Migrations `006–010` & `contact_messages` Submission Contract (Blocker — 3/4 Reviewers):** `home/actions.ts` (`submitContactMessageAction` + `home/validation.ts`) has no spec coverage, and `010_security_hardening_fixes.sql` (`get_my_account_role`, `has_client_exclusive_role`, `is_email_verified`, `is_own_technician`, `enforce_single_account_role`, JWT email-bound RLS) is omitted.
6. **Pagination Contradiction (`12` vs `20`) & `favorites` `POST` Read Proxy (Blocker/Major):** `design_draft.md` mixes `ITEMS_PER_PAGE = 20` (L408, L762, L881) with `12` (`constants.ts` L14), and `favorites/actions.ts` executes duplicate global `POST` Server Actions (`FavoritesSync` + `FavoritesGrid`) for pure reads.

---

## Prioritized Findings & AI Suggestions

### Issue 1 [`egm-zoom-out` + `egm-codebase-details` + `egm-implementation-readiness` + `egm-design`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L119-L126](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L119-L126), [L269-L273](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L269-L273), [L366-L410](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L366-L410), [L615-L623](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L615-L623), [L923-L925](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L923-L925) (also [AGENTS.md#L77](file:///e:/My-Projects-New/daleel-al-sanay3ya/AGENTS.md#L77) vs [client-app/src/proxy.ts](file:///e:/My-Projects-New/daleel-al-sanay3ya/client-app/src/proxy.ts#L1-L198))
* **Discrepancy Description:** `design_draft.md` explicitly rejects `src/proxy.ts` for `client-app` (L120) and omits it from the architecture diagram, file tree, routing matrix, and Phase 9 tasks. In reality, `client-app/src/proxy.ts` actively intercepts `/account/:path*`, `/complete-profile`, `/reset-password`, `/login`, and `/forgot-password`, executing `getUser()`, `verifyClientExclusiveRole()`, and `client_profiles` queries, setting `Cache-Control: no-store, no-cache, must-revalidate, private`, and calling `signOut({ scope: "local" })` even on transient RPC failures (`!roleCheck.allowed && !roleCheck.blockedRole` at L100–117). Destination pages (`/account`, `/complete-profile`, `/reset-password`, `/login`, `/forgot-password`) then call `getCurrentClientProfile()`, duplicating the exact same Auth + RPC + DB round-trips per request. *(Note: `egm-design` also noted `proxy.ts` skips `is_banned` on `/account` — for `/account` specifically that aligns with L623 displaying the ban banner in `account/page.tsx` L101–102, whereas `/complete-profile` lacks that check.)*
* **Rationale:** Leaving `proxy.ts` undocumented causes direct architectural contradiction with `AGENTS.md` L77, double Auth/DB round-trips on every auth-island request, and accidental session destruction on transient `verificationFailed` RPC errors.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified directly in `client-app/src/proxy.ts` (L1–198) and `client-app/src/features/client-auth/queries.ts` (L23–54). Update `design_draft.md` to explicitly document the **scoped `proxy.ts` matcher** (strictly covering `/account/:path*`, `/complete-profile`, `/reset-password`, `/login`, `/forgot-password` while keeping public ISR directory routes excluded), specify that `proxy.ts` handles session cookie refresh/guest-vs-protected redirects without destroying sessions on transient `verificationFailed` errors (and avoids duplicating DB `client_profiles` reads already performed by `getCurrentClientProfile()`), and note the follow-up sync required in `AGENTS.md` L77 and `proxy.ts`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `119–126` (Alternative 5), Lines `269–273` (Mermaid `ClientApp`), Lines `366–367` (file tree), Lines `615–623` (Routing Matrix), Lines `923–925` (Phase 9 Item 92).
  * Change: Update Alternative 5 & Architecture to document scoped `client-app/src/proxy.ts` (`matcher` restricted exclusively to auth/account routes, preserving 100% cookie-free ISR on public directory routes), document `no-store` cache headers, and specify the invariant against signing out on transient `verificationFailed` or duplicating `client_profiles` queries.

---

### Issue 2 [`egm-design` + `egm-implementation-readiness` + `egm-zoom-out`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L104](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L104), [L117](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L117), [L150-L155](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L150-L155), [L769](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L769), [L782](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L782), [L788](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L788), [L792](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L792), [L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L928) (vs `home/queries.ts`, `categories/queries.ts`, `technicians/queries.ts`, `search/queries.ts`, `reviews/queries.ts`, `favorites/queries.ts`, `docs/CACHING.md` L158)
* **Discrepancy Description:**
  1. **24h Cache Poisoning on Transient Errors:** `docs/CACHING.md` (L158) requires `if (error) throw error;` inside `cachedQuery`, which `favorites/queries.ts` (L40) follows. However, `home/queries.ts`, `categories/queries.ts`, `technicians/queries.ts`, `search/queries.ts`, and `reviews/queries.ts` catch all Supabase errors inside `cachedQuery` and return `[]`, `null`, or zeroed stats — persisting transient DB/network outages in `unstable_cache` for up to 24 hours (even causing `/technicians/[id]` to cache `notFound()`).
  2. **Unbounded `unstable_cache` Keys & Filter Sanitization:** `search/queries.ts` (`fetchSearchTechnicians` L179) and `categories/queries.ts` (`getCategoryTechnicians` L229–237) put arbitrary user-typed `query` strings into `unstable_cache` keys (risking cache-storage bloat/DoS). `favorites/queries.ts` (L18–54) omits `UUID_REGEX` validation before `.in("id", sortedIds)` and cache-key joining. `categories/queries.ts` (L210) passes unescaped `%`/`_`/`\` into `.ilike`, `search/queries.ts` (L141) turns `"q=,,,"` into `"   "`, and `resolveActiveTaxonomyId` (L93) interpolates `.or(...)` without escaping PostgREST `.`/reserved tokens.
* **Rationale:** A single transient Supabase outage or bot crawl with random `?q=` strings can poison public pages for 24h or bloat Next.js Data Cache, while non-UUID favorite IDs trigger Postgres `22P02` errors.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in all 6 `queries.ts` files. Document strict `cachedQuery` error propagation (throw on DB error inside `cachedQuery`; handle graceful fallback at boundary/caller outside cache), forbid caching unbounded free-text `?q=` keys in `unstable_cache`, mandate `UUID_REGEX` validation in `favorites/queries.ts` and `categories/queries.ts` (`areaId`), and specify `LIKE`/PostgREST escaping + `query` length caps in `design_draft.md`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `104`, `145–158` (Risks & Mitigations), `769`, `782`, `788`, `792`, `928`.
  * Change: Add explicit cache-poisoning & cache-key-explosion mitigations in Risks & Mitigations and Phase 5 query specs (throw-on-error inside `cachedQuery`, no unbounded `q` in `unstable_cache` keys, `UUID_REGEX` + `LIKE`/PostgREST sanitization).

---

### Issue 3 [`egm-codebase-details` + `egm-implementation-readiness` + `egm-zoom-out`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L323](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L323), [L379-L399](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L379-L399), [L619](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L619), [L923-L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L923-L928)
* **Discrepancy Description:**
  1. `client-auth/actions.ts` does not exist; Server Actions are split into `auth-actions.ts` (`signInWithPasswordAction`, `signUpWithPasswordAction`), `profile-actions.ts` (`completeClientProfileAction`, `updateClientProfileAction`), and `recovery-actions.ts` (`resendConfirmationEmailAction`, `requestPasswordResetAction`, `updatePasswordAction`), all accepting `(_prevState, formData)`.
  2. Google sign-in and sign-out are client hooks (`useGoogleSignIn`, `useClientSignOut` calling `POST /auth/signout/route.ts`), not `signInWithGoogle`/`signOutClient` Server Actions.
  3. Routes live under `src/app/(auth)/` (except `src/app/account/page.tsx`), `/auth/confirm/route.ts` handles both `code` (`exchangeCodeForSession`) and `token_hash` (`verifyOtp` with `ALLOWED_OTP_TYPES`) plus `recovery` branching, and `/auth/signout/route.ts` is omitted.
  4. `reviews/queries.ts` exports `fetchTechnicianReviews` (with `.limit(50)` and `PUBLIC_REVIEW_FIELDS`), not `getPublicTechnicianReviews`.
  5. Active modules `sync-profile.ts`, `email-validation.ts`, `action-helpers.ts`, `client-auth/queries.ts` (`getCurrentClientProfile`, `getMyClientReviews`), and browser hooks `useClientSession.ts` / `useMyTechnicianReview.ts` (which query `client_profiles`, `technician_reviews`, and `rpc("is_own_technician")` directly) are omitted or incomplete.
  6. Line 925 cites broken `?next=` regex `/^\/[^/\\]/` which rejects `"/"` (whereas `sync-profile.ts` `parseSafeRelativeUrl` uses `new URL(trimmed, LOCAL_DUMMY_ORIGIN)` and checks `//`, `/\`, control chars, and `isAuthGuestPath`).
* **Rationale:** Wrong filenames, wrong exported symbol names, omitted routes/hooks, and a broken redirect regex violate Implementation Readiness (Zero-Decision Rule).
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Directly verified against `client-app/src/features/client-auth/*`, `client-app/src/features/reviews/*`, and `client-app/src/app/(auth)/*`. Synchronize Lines `323`, `379–399`, `619`, and `923–928` with the exact file paths, action/query/hook names, and `parseSafeRelativeUrl` contract.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `323`, `379–399`, `619`, `923–928`.
  * Change: Replace stale `client-auth/actions.ts` and non-existent symbol names with exact module split (`auth-actions.ts`, `profile-actions.ts`, `recovery-actions.ts`, `sync-profile.ts`, `email-validation.ts`, `action-helpers.ts`, `queries.ts`), `fetchTechnicianReviews`, `(auth)/` route group + `/auth/signout/route.ts`, `useClientSession` / `useMyTechnicianReview` / `useGoogleSignIn` / `useClientSignOut`, and `parseSafeRelativeUrl` rules.

---

### Issue 4 [`egm-design` + `egm-implementation-readiness` + `egm-codebase-details` + `egm-zoom-out`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L551-L556](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L551-L556), [L646-L651](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L646-L651), [L779-L788](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L779-L788), [L920](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L920), [L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L928)
* **Discrepancy Description:**
  1. **Contradictory tags for `getSearchModalData`:** L788 still claims `getSearchModalData` uses `homeFeatured`, contradicting L646, L920, and `search/queries.ts` L286 (`[categories, areas]`). Furthermore, `getSearchModalData`, `fetchCategoriesWithCounts`, and `fetchCategoryAvailableAreas` scan `public_technicians` while tagging only `taxonomy:categories`/`taxonomy:areas`, creating a conflict with `AGENTS.md` L103 (single-technician changes don't bust `taxonomy:categories`, leaving counts, area pills, and `SearchModal` technicians stale up to 24h).
  2. **`fetchCategoryBySlug` & `fetchRelatedPublicTechnicians` tag drift:** `fetchCategoryBySlug` attaches `CACHE_TAGS.categories` alongside `category:<slug>`; `fetchRelatedPublicTechnicians` attaches `[categories, homeFeatured]` instead of `category:<slug>`.
  3. **Client-supplied `categorySlug` trust in `reviews/actions.ts`:** `upsertReviewAction` (L64) and `deleteMyReviewAction` (L296) accept `categorySlug` from the client and `resolveCategorySlug` (L37–39) short-circuits without DB verification, letting a caller spoof `categorySlug` and leave the real `category:<slug>` list cache stale.
  4. **Missing `category_slug` in `public_technicians`:** Omitting `c.slug AS category_slug` from `public_technicians` forces 3x redundant `categories` queries (`reviews/actions.ts` `resolveCategorySlug`, `client-auth/queries.ts` `getMyClientReviews`, and `technicians/[id]/page.tsx` `getCategories()`).
  5. **Undocumented `updateClientProfileAction` revalidation:** `profile-actions.ts` (L200–214) queries up to 30 authored `technician_reviews` and invalidates `technician:<id>` (`{ expire: 0 }`) + `revalidatePath("/account")`.
* **Rationale:** Contradictory tag contracts cause silent staleness or over-invalidation, client-trusted `categorySlug` enables cache-invalidation bypass, and missing `category_slug` in the view causes unnecessary DB round-trips.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `search/queries.ts` L286, `categories/queries.ts` L88/130/280, `technicians/queries.ts` L121, `reviews/actions.ts` L33–60, `profile-actions.ts` L200–214, and `docs/SCHEMA.sql` L217–242. Align L788 with L646/L920, document exact cache-tag mappings + `updateClientProfileAction` revalidation, require server-authoritative `categorySlug` lookup in `reviews/actions.ts`, and specify adding `c.slug AS category_slug` to `public_technicians`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `551–556`, `646–651`, `779–788`, `924`, `928`.
  * Change: Synchronize `getSearchModalData` tags (remove `homeFeatured` from L788 and document single-technician/taxonomy tag policy), specify server-authoritative `categorySlug` in `reviews/actions.ts`, document `updateClientProfileAction` `technician:<id>` invalidation, and add `c.slug AS category_slug` to `public_technicians`.

---

### Issue 5 [`egm-implementation-readiness` + `egm-codebase-details` + `egm-design`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L291](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L291), [L323](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L323), [L392](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L392), [L501-L512](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L501-L512), [L550-L574](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L550-L574), [L779](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L779), [L913-L917](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L913-L917)
* **Discrepancy Description:**
  1. **Missing `contact_messages` submission contract:** `home/actions.ts` (`submitContactMessageAction`) and `home/validation.ts` (`validateContactInput`, `normalizeContactPhone`) are omitted from Phase 5 (L779) and CUJs. Crucially, `home/actions.ts` L84–90 must call `.insert(...)` **without `.select()`** because `anon` RLS grants `INSERT` only, and uses a honeypot (`website`), length bounds (`senderName` 2..100, `phone` 8..20, `message` 10..2000), and an in-memory IP rate-limit map (5 per 10 min via `headers()`, spoofable via `x-forwarded-for`, with silent error swallowing on L92–106 and loose subject check in `validation.ts` L59–64).
  2. **Omitted DB Migrations `006–010` & Security Functions:** `design_draft.md` L913–917 documents only `005_client_auth_and_reviews.sql`, omitting `006–010` (especially `010_security_hardening_fixes.sql`), leaving undocumented: `get_my_account_role()`, `has_client_exclusive_role()`, `has_technician_exclusive_role()`, `is_email_verified()`, `is_own_technician(uuid)`, `admin_soft_purge_client(uuid)`, `enforce_single_account_role()` triggers (`pg_advisory_xact_lock`), `client_profiles` INSERT RLS binding `email` to verified JWT `auth.jwt() ->> 'email'`, `protect_client_profile_fields()` protecting `email`/`auth_provider`, `technician_reviews` DELETE restricted to `status = 'published'`, `recalculate_technician_rating` resetting `app.allow_rating_sync = 'off'` (in `SCHEMA.sql` vs `005`), and `REVOKE/GRANT` + `search_path = public, pg_temp` hardening.
* **Rationale:** Implementers following `design_draft.md` would miss critical DB RPCs/triggers required by `client-app` runtime guards and risk `42501` RLS errors on `contact_messages`.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified directly in `home/actions.ts`, `home/validation.ts`, `supabase/migrations/010_security_hardening_fixes.sql`, and `docs/SCHEMA.sql`. Add the full `contact_messages` submission & validation contract to Phase 5 / Section 3, and document migrations `006–010` RPCs, triggers, and RLS policies in Sections 3 & Phase 9.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `291`, `392`, `557–574`, `779`, `913–917`.
  * Change: Add `home/actions.ts` & `home/validation.ts` spec (including insert-only `.insert()` without `.select()`, validation limits, honeypot, and rate-limit/error-logging remediation notes), and document all `006–010` DB functions, triggers, and hardened RLS policies.

---

### Issue 6 [`egm-codebase-details` + `egm-implementation-readiness` + `egm-zoom-out`] - Severity: Blocker
* **Affected Scope:** [design_draft.md#L408](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L408), [L762](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L762), [L881](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L881) vs [L38](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L38), [L150](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L150), [L169](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L169), [L675](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L675), [constants.ts#L14](file:///e:/My-Projects-New/daleel-al-sanay3ya/client-app/src/lib/constants.ts#L14)
* **Discrepancy Description:** `design_draft.md` contradicts itself and `constants.ts`: Lines 38, 117, 150, 169, 675, 783, 790 specify `<Pagination PAGE_SIZE={12}>` (matching `ITEMS_PER_PAGE = 12` in `constants.ts` L14), whereas Lines 408, 762, and 881 specify `ITEMS_PER_PAGE = 20` and `"دفعات 20 سجلاً"`.
* **Rationale:** Direct numeric contradiction inside the specification and verification plan.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `client-app/src/lib/constants.ts` L14 (`export const ITEMS_PER_PAGE = 12;`).
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `408`, `762`, `881`.
  * Change: Update `ITEMS_PER_PAGE = 20` -> `ITEMS_PER_PAGE = 12` and `"دفعات 20 سجلاً"` -> `"دفعات 12 سجلاً"`.

---

### Issue 7 [`egm-zoom-out` + `egm-design` + `egm-implementation-readiness`] - Severity: Major
* **Affected Scope:** [design_draft.md#L323](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L323), [L792](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L792) (vs `favorites/actions.ts`, `favorites/queries.ts`, `layout.tsx` L99, `FavoritesSync.tsx`, `FavoritesGrid.tsx`)
* **Discrepancy Description:**
  1. `favorites/actions.ts` remains a `POST` Server Action (`getFavoriteTechniciansAction`) for read-only public data, disabling HTTP caching.
  2. Because `FavoritesSync` is mounted in `RootLayout` (`layout.tsx` L99) and `FavoritesGrid` fetches on `/favorites`, navigating to `/favorites` fires **two concurrent `POST` Server Actions** for the exact same IDs (and `FavoritesSync` fires a `POST` on every initial visit to `/` for users with favorites).
  3. `design_draft.md` L792 omits the critical `FavoriteActionResult` contract: `getPublicTechniciansByIds` throws on DB error so `getFavoriteTechniciansAction` returns `{ success: false, data: [] }`, preventing `FavoritesGrid` / `FavoritesSync` from pruning user `localStorage` during transient outages.
* **Rationale:** RPC-over-`POST` and dual layout/page hydration waste bandwidth and risk wiping user favorites if error semantics are misunderstood.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `layout.tsx` L99, `FavoritesSync.tsx` L16, `FavoritesGrid.tsx` L42–60, and `favorites/actions.ts` L9–27. Document the non-pruning-on-error `FavoriteActionResult` contract in L792 and specify migrating `getFavoriteTechniciansAction` to a single `GET /api/favorites` route (or coordinating `FavoritesSync` / `FavoritesGrid` to avoid duplicate fetches).
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `323`, `792`.
  * Change: Document `FavoriteActionResult` (`success: false` never prunes `localStorage`), deduplicating `FavoritesSync` vs `FavoritesGrid` on `/favorites`, and converting the read proxy to `GET /api/favorites`.

---

### Issue 8 [`egm-design` + `egm-implementation-readiness` + `egm-zoom-out` + `egm-codebase-details`] - Severity: Major
* **Affected Scope:** [design_draft.md#L38](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L38), [L73](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L73), [L150](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L150), [L556](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L556), [L657](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L657), [L675](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L675), [L779-L790](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L779-L790), [L922](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L922), [L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L928)
* **Discrepancy Description:**
  1. **Undocumented row ceilings & truncation:** `home/queries.ts` L24, `categories/queries.ts` L57/256, and `search/queries.ts` L231 hardcode `.limit(1000)` on `public_technicians` (silently truncating category counts, available areas, and `SearchModal` once >1000 technicians exist, with 3x duplicated JS `Map` aggregation); `reviews/queries.ts` L28 hardcodes `.limit(50)` with no pagination (making `RatingSummary` star breakdown diverge from `reviews_count` past 50 reviews); `profile-actions.ts` L206 limits review tag invalidation to `.limit(30)`; and `searchPublicTechnicians` defaults `options.limit ?? 20` (clamped `1..1000`), while `search/page.tsx` passes `100` and supports undocumented `sort = "name"`, `resolveActiveTaxonomyId` (UUID/slug/name), and 4-column `.ilike`.
  2. **Client-side vs DB rating sort in categories:** `getCategoryTechnicians` always fetches `.order("created_at DESC")` up to `limit = 100` while `CategoryTechniciansView` sorts `sort=rating` in client JS, truncating top-rated technicians if a category exceeds 100 entries. Also `getCategoryTechnicians` performs an uncached `categories` lookup if `categorySlug` is omitted.
  3. **Duplicated phone normalization:** `lib/utils.ts` repeats Arabic-to-Western digit regex across 4 functions (`formatTelUrl`, `formatEgyptianWhatsAppUrl`, `formatPhoneNumber`, `sanitizeEgyptianPhone`), `home/validation.ts` adds a 5th (`normalizeContactPhone`), and Line 657 still cites `sanitizePhoneNumber`.
* **Rationale:** Hidden truncation limits, inconsistent `sort=rating` behavior vs `search`, and duplicated phone/count logic create silent scalability bugs and maintenance drift.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `home/queries.ts`, `categories/queries.ts`, `search/queries.ts`, `reviews/queries.ts`, `lib/utils.ts`, and `home/validation.ts`. Document all actual limits (`1000`, `50`, `30`, default `20`/`100`, `200`/`500` taxonomy caps), `sort = "name" | "rating" | "recent"`, and `CategoryTechniciansView` rating-sort limitation in `design_draft.md`, fix L657 `sanitizePhoneNumber` -> `sanitizeEgyptianPhone`, and record the recommended DB-level count/sort & helper consolidation.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `145–158`, `556`, `657`, `675`, `779–790`, `922`, `928`.
  * Change: Document all query bounds, search options (`sort = "name" | "rating" | "recent"`), `1000`/`50`/`30` scaling ceilings & follow-up mitigations, and unify `sanitizeEgyptianPhone` naming.

---

### Issue 9 [`egm-design` + `egm-zoom-out` + `egm-implementation-readiness`] - Severity: Major
* **Affected Scope:** [design_draft.md#L119-L126](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L119-L126), [L398-L399](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L398-L399), [L619](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L619), [L924-L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L924-L928) (vs `sync-profile.ts`, `auth-actions.ts`, `recovery-actions.ts`, `action-helpers.ts`, `callback/route.ts`, `confirm/route.ts`, `useClientSession.ts`, `useMyTechnicianReview.ts`, `reviews/actions.ts`)
* **Discrepancy Description:**
  1. **Silent error fallback in `syncClientProfile` (`sync-profile.ts` L190–198, 260–267):** DB `selectError` or non-`23505` `insertError` returns `profile: null` with no error flag, causing `account/page.tsx` L35 to redirect to `/complete-profile` in a broken loop. Also `resolveDefaultFullName` L85 trims *before* `.slice(0, 80)` instead of after (risking `char_length(trim(full_name)) < 2` Postgres constraint failure), and `/auth/callback` & `/auth/confirm` omit checking `roleVerificationFailed` (allowing fail-open redirect if `get_my_account_role` errors).
  2. **Origin resolution & email validation drift:** `action-helpers.ts` falls back to `http://localhost:3000` if `NEXT_PUBLIC_SITE_URL` is unset in production; `/auth/callback` & `/auth/confirm` use `new URL(request.url).origin` (unsafe behind reverse proxies); login/reset actions check `email.includes("@")` rather than `EMAIL_FORMAT_REGEX`, `signUpWithPasswordAction` reveals registered emails (`identities.length === 0`), and `requestPasswordResetAction` lacks rate limiting.
  3. **High client-island Auth/DB QPS & duplication:** `useClientSession.ts` L104 re-runs `getSession()` + `getUser()` + `rpc('get_my_account_role')` + `client_profiles` on every `pathname` change across public pages, and duplicates the same calls in `useMyTechnicianReview.ts` on `/technicians/[id]`. Meanwhile `reviews/actions.ts` L202–275 runs 3 extra diagnostic queries + 2 RPCs after an RLS failure despite having already checked profile/role upfront, and `verifyClientExclusiveRole` + `email_confirmed_at` guards are duplicated across ~10 entry points.
* **Rationale:** Unhandled DB/RPC failures, proxy origin mismatches, and per-navigation client auth waterfalls degrade reliability and security.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified across all `client-auth` and `reviews` files. Document the auth/session/error invariants (`SyncClientProfileResult` error flag, `roleVerificationFailed` fail-closed check in callbacks, shared origin helper, single `requireVerifiedClient` guard + shared client session context instead of per-navigation/per-hook round-trips) in `design_draft.md` Section 5/6 & Phase 9.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `619–623`, `641–651`, `924–928`.
  * Change: Specify explicit `syncClientProfile` error handling, `roleVerificationFailed` callback enforcement, safe production `NEXT_PUBLIC_SITE_URL` origin handling, and consolidated server/client session guard design.

---

### Issue 10 [`egm-zoom-out` + `egm-implementation-readiness` + `egm-design`] - Severity: Major
* **Affected Scope:** [design_draft.md#L82-L158](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L82-L158), [L923-L925](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L923-L925) (vs `email-validation.ts` L1–129, `auth-actions.ts` L137–145)
* **Discrepancy Description:** `client-auth/email-validation.ts` performs disposable-domain blocklisting (18 domains) and live `node:dns/promises` `resolveMx` / `resolve4` queries (2500ms `Promise.race` timeout, fail-open on transient DNS timeouts) during `signUpWithPasswordAction`. None of this is documented in `design_draft.md` (Phase 9, Alternatives Considered, or Risks & Mitigations), nor is the trade-off evaluated given Supabase already enforces `email_confirmed_at` before profile creation or reviews.
* **Rationale:** Undocumented runtime DNS calls add Node runtime coupling and signup latency without documented rationale or alternatives comparison.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `client-app/src/features/client-auth/email-validation.ts` L1–129. Document `email-validation.ts` in Phase 9 and add its trade-offs/alternatives to `Alternatives Considered` & `Risks & Mitigations`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `82–158`, `398`, `924`.
  * Change: Add `email-validation.ts` (`validateClientEmailDomain`: 18-domain blocklist + MX/A DNS check with 2500ms fail-open timeout) to Phase 9 and record its latency/YAGNI trade-off in Alternatives/Risks.

---

### Issue 11 [`egm-implementation-readiness` + `egm-codebase-details`] - Severity: Major
* **Affected Scope:** [design_draft.md#L806-L822](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L806-L822), [L878-L889](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L878-L889), [L911](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L911), [L942-L946](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L942-L946) (vs [docs/CACHING.md#L19-L22](file:///e:/My-Projects-New/daleel-al-sanay3ya/docs/CACHING.md#L19-L22))
* **Discrepancy Description:**
  1. Verification Plan L878 still cites `"الجداول الخمسة"` (stale MVP table count) and L881 cites 20-item batches.
  2. Phase 5 & Phase 9 verification plans omit explicit tests for: `submitContactMessageAction` (validation, honeypot, rate limit, `anon` insert-only), `wrong_role_admin`/`wrong_role_technician` blocking, unconfirmed email blocking, disposable/MX domain checks, `is_banned`/`is_deleted` & hidden-review immutability, `updateClientProfileAction` revalidating authored technician cache tags, `favorites` non-pruning on error, and `/auth/confirm` recovery/OTP flows.
  3. `docs/CACHING.md` (L19–22) still prohibits `cookies()` and `headers()` across *all* of `client-app`, contradicting Phase 9 `server.ts` (`cookies()`) and `home/actions.ts` / `action-helpers.ts` (`headers()`), and `design_draft.md` L911 omits updating `docs/CACHING.md`.
* **Rationale:** Core data-submission invariants lack verification criteria, and `docs/CACHING.md` contradicts `AGENTS.md` and `client-app` v2 auth/contact actions.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `design_draft.md` L806–822, L878–889, L911, L942–946 and `docs/CACHING.md` L19–22.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `806–822`, `878–881`, `911`, `942–946`.
  * Change: Update table count (8 tables), pagination batch (`12`), include `docs/CACHING.md` in L911 doc alignment, and add the missing Phase 5/9 data-fetching & submission verification items.

---

### Issue 12 [`egm-codebase-details` + `egm-implementation-readiness` + `egm-design`] - Severity: Nit
* **Affected Scope:** [design_draft.md#L66](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L66), [L72](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L72), [L365](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L365), [L772-L773](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L772-L773), [L785](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L785), [L895](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L895), [L899](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L899), [L927-L928](file:///e:/My-Projects-New/daleel-al-sanay3ya/design_draft.md#L927-L928)
* **Discrepancy Description:**
  - L66 cites `NEXT_PUBLIC_ADMIN_WHATSAPP` for `client-app`, whereas `constants.ts` L17–20 hardcodes `ADMIN_PHONE_NUMBER` / `ADMIN_WHATSAPP_NUMBER`.
  - L365 & L895 cite `/og-image.png` (`1200x630`), whereas `constants.ts` L12 & `layout.tsx` use `DEFAULT_OG_IMAGE = "/web-app-manifest-512x512.png"`.
  - `client-app/next.config.ts` omits `bodySizeLimit` (only needed in `admin-app`/`technician-app`) and sets `allowedDevOrigins: ["192.168.1.5"]`.
  - L899 omits `"/offline"` from `robots.ts` disallow list.
  - L772 omits `/api/revalidate` regex `/^[\p{L}\p{N}_-]+$/u`, partial `rejected` HTTP 200 semantics, and JSON payload `{ revalidated, tags, rejected?, timestamp }`; L773 omits `/api/search-data` 500 fallback shape and `useSearchData` 5-min in-memory cache (`{ cache: "no-store" }`); L927–928 omit explicit columns of `PUBLIC_TECHNICIAN_FIELDS` (16 cols), `PUBLIC_REVIEW_FIELDS` (7 cols), and `CLIENT_PROFILE_FIELDS` (10 cols).
* **Rationale:** Aligns remaining configuration, route contract, and column-projection details so `design_draft.md` matches the codebase 1:1.
* ***AI Suggestion:*** **PROPOSE FIX**
* ***Justification:*** Verified in `constants.ts`, `next.config.ts`, `robots.ts`, `api/revalidate/route.ts`, `api/search-data/route.ts`, `useSearchData.ts`, `technicians/queries.ts`, `reviews/queries.ts`, and `sync-profile.ts`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Lines `66`, `72`, `365`, `772–773`, `785`, `895`, `899`, `927–928`.
  * Change: Update those exact lines with verified constants, config settings, `robots.ts` `/offline` disallow, route JSON schemas/regexes, and explicit field projections.
