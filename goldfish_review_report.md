# Goldfish Annotated Review Report (Round 1: client-app Phase 5)

**Target:** `design_draft.md` (Lines 590–606 & Architectural Layout Lines 283–300)  
**Standard:** `implementation-readiness-standard.md` & `AGENTS.md`  
**Reviewers:** `egm-implementation-readiness` (Pragmatic Tech Lead), `egm-codebase-details` (Pedantic Quality Auditor)  
**Status:** Resolved (Approved by User & Applied to `design_draft.md`)

---

## Executive Summary & Reviewer Convergence
Both Goldfish reviewers converged on critical architectural and documentation drifts in `design_draft.md`:
1. **Structural Feature Drift (Blocker):** The draft specifies a monolithic `features/directory/` which directly contradicts `AGENTS.md` (Section 4) and the actual modular implementation (`home`, `categories`, `technicians`, `search`).
2. **Ghost References & Architectural Violations (Blocker):** The draft lists `lib/supabase/client.ts` and `lib/phone.ts`. In reality, `client-app` is strictly Server-rendered with zero client sessions (`persistSession: false`), and phone helpers are consolidated in `src/lib/utils.ts`.
3. **App Router URL State & Pagination (Blocker/Major):** The draft left pagination and filter query parameter contracts unspecified (Zero-Decision violation).
4. **Scope Drift & Missing Routes (Major):** The draft only listed `/` and `/technicians/[id]`, omitting `/search`, `/categories`, `/categories/[slug]`, `/about`, `/terms`, and `/privacy`.
5. **Component Discrepancies & Primitives (Major):** UI primitives and layout components (`MobileBottomNav`, `StickyProfileBar`, `Footer`) were omitted from the Phase 5 task list.
6. **Version Drift (Major):** Draft cites `Next.js 15` while the project standard is `Next.js 16.4.6`.

---

## Prioritized Findings & AI Suggestions

### Finding 1 [egm-implementation-readiness + egm-codebase-details] - Severity: Blocker
* **Affected Scope:** `design_draft.md#L288-L291` & `design_draft.md#L598-L605` (Tasks 47–52, 54)
* **Discrepancy Description:** The draft collapses all client functionality into a single `src/features/directory/` folder, contradicting `AGENTS.md` (Section 4) which dictates `src/features/: home · categories · technicians`. The actual codebase correctly implements modular features: `home`, `categories`, `technicians`, and `search`.
* **Rationale:** A developer following the draft would recreate a redundant `directory` feature, breaking existing architecture and imports.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Align `design_draft.md` with `AGENTS.md` and the actual codebase by replacing `features/directory/` with the modular features: `home`, `categories`, `technicians`, and `search`.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 288–291 and lines 598–605.
  * Change: Update the directory layout and task list to reflect `features/home/`, `features/categories/`, `features/technicians/`, and `features/search/`.

---

### Finding 2 [egm-codebase-details] - Severity: Blocker
* **Affected Scope:** `design_draft.md#L296` & `design_draft.md#L595` (Task 44)
* **Discrepancy Description:** The draft lists `client-app/src/lib/supabase/client.ts` and `server.ts`. `client.ts` does not exist in the codebase.
* **Rationale:** Per `AGENTS.md`, `client-app` is guest-only and cookie-free with zero Auth. There is no need for a browser Supabase client. Data is fetched exclusively server-side via `public_technicians` View using `createPublicServerClient()` (`persistSession: false`, `autoRefreshToken: false`) in `lib/supabase/server.ts`.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Eliminate ghost file `client.ts` and document `lib/supabase/server.ts` with its exact configuration.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 296 and 595.
  * Change: Replace `client.ts و server.ts` with `client-app/src/lib/supabase/server.ts: createPublicServerClient() للقراءة الحصرية من View public_technicians بدون جلسات أو كوكيز.`

---

### Finding 3 [egm-codebase-details + egm-implementation-readiness] - Severity: Blocker
* **Affected Scope:** `design_draft.md#L298` & `design_draft.md#L597` (Task 46)
* **Discrepancy Description:** The draft schedules creation of `client-app/src/lib/phone.ts`. This file does not exist, as phone utilities (`formatTelUrl`, `formatEgyptianWhatsAppUrl`, `formatPhoneNumber`) are centralized in `client-app/src/lib/utils.ts` per `AGENTS.md` (Section 4).
* **Rationale:** Creating `phone.ts` duplicates logic and violates `AGENTS.md`.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Replace `lib/phone.ts` with `src/lib/utils.ts` and add `src/lib/constants.ts`.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 298 and 597.
  * Change: Reference `client-app/src/lib/utils.ts` for phone formatting and category color helpers, and `client-app/src/lib/constants.ts` for app constants.

---

### Finding 4 [egm-implementation-readiness] - Severity: Blocker
* **Affected Scope:** `design_draft.md#L598-L601` (Tasks 47, 50) & `CUJ 1`
* **Discrepancy Description:** Zero-Decision violation on pagination and the "تحميل المزيد" (Load More) mechanism in Next.js App Router (RSC).
* **Rationale:** The draft mandates `LIMIT 20` and "تحميل المزيد" but does not define whether pagination uses URL `searchParams` (`?page=...`), a Server Action appending to client state, or a route handler.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Define the exact pagination architecture: URL `searchParams` (`page`, default 1) with Server Component rendering for deterministic SSR and SEO, plus Server Action `fetchMoreTechniciansAction` for appending cards if client-side infinite loading is desired.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 598–601.
  * Change: Specify URL pagination with `searchParams` (`page=1, 2, ...`), `LIMIT 20` and `ORDER BY created_at DESC`, with fallback and empty state specifications.

---

### Finding 5 [egm-codebase-details] - Severity: Major
* **Affected Scope:** `design_draft.md#L284-L287` & `design_draft.md#L590-L606`
* **Discrepancy Description:** The draft lists only `/` and `/technicians/[id]`, omitting implemented routes: `/search`, `/categories`, `/categories/[slug]`, `/about`, `/terms`, and `/privacy`.
* **Rationale:** Scope drift between technical documentation and production routes.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Document all existing `client-app` routes in the architecture and Phase 5 task breakdown.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 284–287 and 590–606.
  * Change: Add entries for `/search`, `/categories`, `/categories/[slug]`, `/about`, `/terms`, and `/privacy`.

---

### Finding 6 [egm-implementation-readiness + egm-codebase-details] - Severity: Major
* **Affected Scope:** `design_draft.md#L293-L294` & `design_draft.md#L590-L606`
* **Discrepancy Description:** Shared UI primitives (`Button`, `Badge`, `Card`, `Skeleton`, `Input`, `Select`, `Avatar`, `Separator`) and layout components (`Header`, `Footer`, `ThemeToggle`, `MobileBottomNav`, `FloatingWhatsAppButton`, `ScrollToTopButton`) are not listed as tasks in Phase 5.
* **Rationale:** Implementation plans must provide an explicit file boundary for all necessary components.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Add tasks for `src/components/ui/` and `src/components/layout/` detailing Radix primitives and Semantic Tokens styling.
* ***Proposed Edit:***
  * Location: `design_draft.md` Phase 5 task list.
  * Change: Add explicit tasks for UI primitives and layout components.

---

### Finding 7 [egm-codebase-details] - Severity: Major
* **Affected Scope:** `design_draft.md#L294` & `design_draft.md#L604` (Task 53)
* **Discrepancy Description:** The draft lists `components/layout/ContactBar.tsx`. In the codebase, this is split into `features/technicians/components/StickyProfileBar.tsx` (technician-specific) and `components/layout/MobileBottomNav.tsx` (global navigation).
* **Rationale:** Placing a technician-specific contact bar in global `layout/` violates feature boundaries.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Correct Task 53 to document `StickyProfileBar.tsx` inside `features/technicians/components/` and `MobileBottomNav.tsx` in `components/layout/`.
* ***Proposed Edit:***
  * Location: `design_draft.md` lines 294 and 604.
  * Change: Replace `ContactBar.tsx` with `StickyProfileBar.tsx` and `MobileBottomNav.tsx`.

---

### Finding 8 [egm-implementation-readiness] - Severity: Major
* **Affected Scope:** `design_draft.md#L599-L602` (Tasks 48, 50, 51)
* **Discrepancy Description:** Missing URL state contract for filters in `client-app`.
* **Rationale:** Per `AGENTS.md` (Rule 5.A), filters (`category`, `area`, `q`, `page`) must reside in URL `searchParams` as the single source of truth, read in `page.tsx` via `await searchParams`, updated via `router.replace(..., { scroll: false })`, and wrapped in `<Suspense>`.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Explicitly document the URL parameter schema and `<Suspense>` boundary in `design_draft.md`.
* ***Proposed Edit:***
  * Location: `design_draft.md` Task 48 and Task 51.
  * Change: Document `?category=<slug>&area=<slug>&q=<text>&page=<number>` and `<Suspense>` wrapping.

---

### Finding 9 [egm-implementation-readiness] - Severity: Major
* **Affected Scope:** `design_draft.md#L595-L598` (Tasks 44–47)
* **Discrepancy Description:** Omission of TypeScript data contract interfaces and query function signatures for `client-app`.
* **Rationale:** Implementers need exact type definitions (`PublicTechnician`, `CategoryWithCount`, `HomeStats`) to avoid guesswork.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Document `PublicTechnician` interface and key query signatures in the plan.
* ***Proposed Edit:***
  * Location: `design_draft.md` Task 47.
  * Change: Insert the `PublicTechnician` TypeScript contract.

---

### Finding 10 [egm-implementation-readiness] - Severity: Major
* **Affected Scope:** `design_draft.md#L664` (Verification Plan)
* **Discrepancy Description:** Informal manual test instructions lacking structured edge cases (empty states, phone sanitation tests, null avatars/bios, query errors).
* **Rationale:** The Implementation Readiness Standard mandates explicit verification test cases.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Detail specific edge-case test items in the Phase 5 verification matrix.
* ***Proposed Edit:***
  * Location: `design_draft.md` line 664.
  * Change: Expand verification with unit test assertions for `utils.ts` and UI state tests for empty/error states.

---

### Finding 11 [egm-implementation-readiness + egm-codebase-details] - Severity: Major
* **Affected Scope:** `design_draft.md#L591` (Task 40)
* **Discrepancy Description:** Version drift: Draft specifies `Next.js 15` while `client-app/package.json` and the repo standard is `Next.js 16.4.6`.
* **Rationale:** Next.js 16 introduces asynchronous `params` and `searchParams` and Turbopack conventions.
* ***AI Suggestion:*** PROPOSE FIX
* ***Justification:*** Update version to `Next.js 16.4.6`.
* ***Proposed Edit:***
  * Location: `design_draft.md` line 591.
  * Change: Replace `Next.js 15` with `Next.js 16.4.6`.
