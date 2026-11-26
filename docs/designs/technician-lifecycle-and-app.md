# Technician Lifecycle & `technician-app` Portal (with Cross-App Tracking, Plans & Admin Operations)

* **Author:** Daleel Dev
* **Status:** Approved
* **Date:** 2026-11-26

--------------------------------------------------------------------------------

## Overview

Daleel Al-Sanay3ya is a local Egyptian craftsmen directory connecting customers directly to technicians by phone (`tel:`) and WhatsApp (`wa.me/`) without commissions or booking middlemen. The monorepo already runs two Next.js `16.4.6` applications (`client-app` on port `3000` and `admin-app` on port `3001`) backed by Supabase. The third application, `technician-app` (port `3002`), has not been built yet.

This design covers Phase 1 self-service technician onboarding and retention under a `$0` ongoing paid external services constraint (operating within Supabase, SMTP, and Cloudflare free-tier quotas):
1. **`technician-app` (Port `3002`):** Allows technicians to sign in via Google or Email/Password, submit their profile and front National ID photo, inspect their 5-condition directory visibility status, view in-portal view and contact-click metrics (hidden below `5` in 30 days) alongside read-only customer reviews, edit permitted contact details, and renew across four subscription tiers (`1m / 3m / 6m / 1y`).
2. **`client-app` (Port `3000`):** Adds PII-free, cookie-free daily engagement tracking (`profile_view`, `tel:`, and `wa.me/` clicks) and optional Google Analytics (`GA4`) without breaking static/ISR caching on public directory routes, and decouples the public `"موثق"` (Verified) badge, `"موثق فقط"` (Verified Only) filter, and equal-rating tie-breaker ranking onto a separate `is_verified` boolean.
3. **`admin-app` (Port `3001`):** Adds an expiring-soon (`<= 5` days) manual WhatsApp reminder queue, technician engagement statistics, plan-aware receipt approvals, a manual `is_verified` toggle, and guarded hard-deletion strictly for duplicate admin-seeded (`user_id IS NULL`) listings.

## The Problem

Today, technicians have no self-service way to register, submit their National ID, inspect why they are hidden or visible, check whether the directory is sending them profile views or contact clicks, or renew across multi-month plans. On the operator side, admins cannot track which directory listings generate phone/WhatsApp clicks, cannot isolate technicians whose subscriptions expire within days to remind them before they drop off the directory, cannot distinguish a basic ID-approved listing from an independently verified technician (`is_verified`), and cannot safely remove duplicate admin-seeded (`user_id IS NULL`) profiles when a technician self-registers.

The proposed solution completes the three-app architecture with `$0` ongoing paid external services by:
* Supporting onboarding and renewal through a mobile-first portal (`technician-app`) that explains ID privacy upfront, diagnoses all five directory visibility rules in plain Arabic, and pairs renewal tiers (`500 / 1,350 / 2,400 / 4,200` EGP) with in-portal view and contact-click metrics (suppressing raw numbers below `5` over 30 days so low early traffic does not discourage new accounts).
* Giving clients a `"موثق فقط"` filter and `"موثق"` badge backed strictly by an admin-controlled `is_verified` boolean (admin-curated trust vetting beyond front-ID directory admission) rather than conflating directory admission (`verification_status = 'approved'`) with verified badge status.
* Equipping admins in `admin-app` with expiring-subscription reminders (including daily send-cap warnings to protect personal WhatsApp accounts), plan-matched receipt reviews, and guarded duplicate cleanup strictly restricted to `user_id IS NULL` rows (with an impact-warning modal displaying review counts and remaining days before deletion), while keeping self-registered (`user_id IS NOT NULL`) accounts deactivation-only (`is_active = false`).

## Goals

* **Launch `technician-app` (Port `3002`):** Deliver a mobile-first portal using `src/proxy.ts` (`sb-tech-auth`), strict `1 Account = 1 Role` isolation, free custom SMTP email verification + Google Sign-In, `< 400KB` ID compression, and a 5-condition visibility card.
* **Deliver Measurable Phase 1 Growth & Retention KPIs (Evaluated Across 30-Day Rolling Cohorts):**
  * Achieve `>= 60%` onboarding completion rate (authenticated technician signups submitting a front ID card, tracked externally via Supabase Auth/SQL because `admin-app` cannot read `auth.users`).
  * Deliver `>= 2` contact clicks (`tel:` + `wa.me/`) per month per active technician (`is_active = true`, `verification_status = 'approved'`, `subscription_ends_at > now()`).
  * Achieve `>= 15%` conversion rate from the default `30`-day free trial to paid plans (`1m / 3m / 6m / 1y`).
* **Decouple Public Verification Badge (`is_verified`):** Separate directory admission (`verification_status = 'approved'`, labeled `"حساب معتمد"`) from the admin-vetted `"موثق"` badge (`is_verified = true`), giving clients a `"موثق فقط"` filter and equal-rating ranking priority while giving admins a manual toggle.
* **Enable Free-Tier Lead & Traffic Visibility:** Record daily profile views and direct-contact (`tel:` / `wa.me/`) clicks in Postgres without breaking `client-app` public ISR caching, alongside optional `GA4` traffic analytics.
* **Plan-Aware Approvals, Expiry Reminders & Guarded Cleanup:** Support plan-aware subscription approvals (`30 / 90 / 180 / 365` days with admin override), an expiring-soon (`<= 5` days) WhatsApp queue with reminder timestamps, and guarded deletion strictly for duplicate `user_id IS NULL` records.

## Non-Goals

* **Paid External Services (`$0` Budget):** No paid email services beyond free tiers (`Resend`/`Brevo`), no paid WhatsApp Business API, and no automated payment gateways (`Paymob`/`Stripe`).
* **Client Web Push Notifications:** Excluded to avoid permission fatigue and iOS PWA restrictions for guest visitors.
* **In-App Review Replies & Dedicated `review_reports` Table (Phase 2):** In-app technician replies to customer reviews are excluded, and a dedicated `review_reports` moderation table/queue is deferred to Phase 2 (Phase 1 provides read-only reviews plus a prefilled `"الإبلاغ عن تقييم"` WhatsApp link to Admin).
* **Technician Work Gallery / Portfolio (Phase 2):** Multi-photo project galleries are deferred until after core `technician-app` launch.
* **Hard-Deleting Self-Registered Accounts (`user_id IS NOT NULL`):** Only admin-seeded (`user_id IS NULL`) listings may be hard-deleted; self-registered accounts must use `is_active = false` deactivation.
* **Onboarding Phone Blocking, Multi-Area Profiles & Back-of-ID Upload:** Duplicate phone numbers are not blocked at onboarding; technicians remain limited to one area and front National ID upload only.

## Open Questions

* **Resolved — Payment Wallet Handles:** Confirmed by the user that `NEXT_PUBLIC_VODAFONE_CASH_NUMBER` defaults to `"01019979315"` (`ADMIN_PHONE_NUMBER`) and `NEXT_PUBLIC_INSTAPAY_HANDLE` is read from `.env` (no open blocking questions remain).

## Critical User Journeys (CUJs)

### CUJ 1: Technician Onboarding & Asynchronous Admin Approval (`technician-app` -> `admin-app`)
* **Given**: A technician visits `technician-app` (port `3002`) with no existing `client_profiles` or `admin_users` record for that email/Google identity.
* **When**: They sign in via Google or verified Email/Password, read the 3-point ID privacy notice on `/onboarding`, submit profile details (`full_name`, `category_id`, single `area_id`, `phone`, `whatsapp`, `bio`, optional avatar) and a compressed front ID photo (`< 400KB`), and subsequently an Admin approves their ID in `admin-app`.
* **Then**: Upon approval (`approve_technician`), they receive a `30`-day trial, `/dashboard` confirms all 5 `public_technicians` visibility conditions pass, `"مشاركة صفحتي"` (Share My Profile) activates, and `full_name`, `category_id`, `id_card_path`, and `is_verified` remain locked against self-edits.

### CUJ 2: Client Discovery, `"موثق فقط"` Filtering & Direct Contact (`client-app`)
* **Given**: A guest visitor browses `/`, `/categories/[slug]`, or `/search` on `client-app` (port `3000`).
* **When**: They optionally enable the `"موثق فقط"` (Verified Only) filter, open a technician's `/technicians/[id]` page, and tap `"اتصال"` (`tel:`) or `"واتساب"` (`wa.me/`).
* **Then**: Only technicians with `is_verified = true` display the `"موثق"` badge (and rank above unverified peers with identical ratings), public directory pages serve cookie-free ISR content, and client beacons record at most one `profile_view` and one click per contact channel (`tel:` / `wa.me/`) per browser session per Cairo day into `technician_daily_stats` (independently of `GA4` event firing).

### CUJ 3: Engagement Metrics, Plan Renewal & Review Reporting (`technician-app` ↔ `admin-app`)
* **Given**: An approved technician opens `/dashboard` as their `30`-day trial or subscription approaches expiry, or after receiving a manual WhatsApp reminder from an Admin's `<= 5` days queue.
* **When**: They check their engagement summary (showing profile/sharing tips instead of numbers when 30-day `views + calls + whatsapp < 5`) and pick a renewal plan (`1m` 500 EGP, `3m` 1,350 EGP, `6m` 2,400 EGP, or `1y` 4,200 EGP) to upload a transfer receipt (or open WhatsApp renewal), **or** tap `"الإبلاغ عن تقييم"` on a customer review.
* **Then**: Receipt submission snapshots the selected plan's duration/price server-side for plan-matched Admin approval (triggering `/api/revalidate` on `client-app`), while `"الإبلاغ عن تقييم"` opens a prefilled WhatsApp message to Admin containing technician and review identifiers so the Admin can moderate it via `/reviews`.

### CUJ 4: Admin `is_verified` Toggle & Guarded Duplicate Cleanup (`admin-app`)
* **Given**: An Admin manages technicians in `admin-app` (port `3001`), including legacy `user_id IS NULL` listings and self-registered technicians.
* **When**: The Admin toggles `is_verified` on a vetted technician, or initiates deletion on a duplicate `user_id IS NULL` record after reviewing the impact warning modal (`reviews_count` and remaining active days).
* **Then**: `is_verified` updates immediately and invalidates `technician:<id>`, `category:<slug>`, and `home:featured` in `client-app`, while guarded deletion removes only `user_id IS NULL` rows plus orphaned `avatars` objects (invalidating `taxonomy:categories` only if `was_publicly_visible = true`) and rejects hard-deletion of `user_id IS NOT NULL` accounts.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

The system connects three independent Next.js `16.4.6` (React `19.3.0`, Tailwind CSS v4) applications to a single Supabase project (`Postgres`, `Auth`, `Storage`) without introducing shared runtime packages that violate per-app isolation in `AGENTS.md`. Each app keeps isolated auth cookies (`sb-client-auth`, `sb-admin-auth`, `sb-tech-auth`), while `technician-app` and `admin-app` notify `client-app` of state changes through its `/api/revalidate` webhook.

```mermaid
flowchart LR
    Visitor["Client Browser (:3000)"] -->|"ISR Cached Pages + ?verified=1"| ClientApp["client-app (Next.js 16.4.6)"]
    Visitor -->|"sendBeacon / keepalive (POST /api/track)"| TrackAPI["client-app /api/track (Origin check)"]
    Visitor -->|"Optional GA4 events"| GA4["Google Analytics 4"]
    TrackAPI -->|"RPC track_technician_event + TRACKING_SECRET"| DB[("Supabase Postgres")]

    Tech["Technician Mobile (:3002)"] -->|"sb-tech-auth + proxy.ts"| TechApp["technician-app (Next.js 16.4.6)"]
    TechApp -->|"Profile, Stats, Plans, Reviews"| DB
    TechApp -->|"Compressed <400KB ID & Receipts"| Storage[("Supabase Storage: avatars, id-cards, receipts")]
    TechApp -->|"POST /api/revalidate (profile edit)"| ClientApp

    Admin["Admin Operator (:3001)"] -->|"sb-admin-auth + is_admin()"| AdminApp["admin-app (Next.js 16.4.6)"]
    AdminApp -->|"Approve, Verify, Stats, Guarded Delete"| DB
    AdminApp -->|"Signed URLs + Cleanup"| Storage
    AdminApp -->|"POST /api/revalidate (verify/approve/delete)"| ClientApp
```

### Existing Baseline Contracts Referenced
* **Technician Lifecycle & Locks:** `verification_status` uses enum `('pending', 'approved', 'rejected')`. Existing RPC `approve_technician(p_technician_id, p_trial_days DEFAULT 30)` atomically marks `'approved'` and grants a first-time trial when `subscription_ends_at IS NULL`. Existing `BEFORE UPDATE` trigger `protect_technician_fields()` blocks non-admin updates to `user_id`, `subscription_ends_at`, `is_active`, `avg_rating`, `reviews_count`, `verification_status`, `rejection_reason`, and `id_card_path` (once `'approved'`), while resetting `'rejected'` -> `'pending'` and clearing `rejection_reason` when `id_card_path` changes.
* **Role Isolation (`1 Account = 1 Role`):** `is_email_verified()` is defined in `006_enforce_verified_client_email.sql`, `get_my_account_role()` (returning `'admin' | 'technician' | 'client' | null`, where SQL `NULL` / JSON `null` indicates an unassigned account) and `has_technician_exclusive_role()` are defined in `007_role_isolation.sql`, and `010_security_hardening_fixes.sql` hardens their `search_path`.
* **On-Demand Cache Revalidation (`/api/revalidate`):** `client-app` authenticates `POST` requests with header `x-revalidate-secret: REVALIDATION_SECRET` (`timingSafeEqual`, max 30 tags), invalidating `technician:<id>` immediately (`{ expire: 0 }`) and `home:featured`, `category:<slug>`, `taxonomy:categories`, and `taxonomy:areas` with `"max"`. Per `AGENTS.md` §5.ج and `docs/CACHING.md`, single-technician mutations must never invalidate `taxonomy:areas`, and may invalidate `taxonomy:categories` only when public directory category counts change (`admin-app/src/lib/cache-tags.ts` supports `{ includeCategoriesTaxonomy?: boolean }`).

### 1. Database & Storage Layer (`supabase/` — Stage 1)

* **`public.technicians` Extensions:**
  * Add `is_verified boolean NOT NULL DEFAULT false` (all existing, self-registered, and `admin_create_technician` records start `false`) and `last_expiry_reminder_at timestamptz NULL`.
  * Update `public.public_technicians` view via `CREATE OR REPLACE VIEW`, appending `t.is_verified` as the **18th column** after `c.slug AS category_slug`.
  * Replace `idx_technicians_category_rating_sort` with a partial composite index on `(category_id, avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC) WHERE verification_status = 'approved' AND is_active = true` to support equal-rating tie-breaking and `"موثق فقط"` filtering.
  * Update `protect_technician_fields()` (`BEFORE UPDATE`) so non-admins cannot modify `is_verified` or `last_expiry_reminder_at` unconditionally, and cannot modify `full_name`, `category_id`, or `id_card_path` once `OLD.verification_status = 'approved'`.
  * Update `"Technician creates own profile"` (`INSERT` RLS) to enforce `(select public.is_email_verified()) AND is_verified = false AND last_expiry_reminder_at IS NULL` alongside existing checks (`avg_rating = 0`, `reviews_count = 0`, `rejection_reason IS NULL`).
* **Multi-Tier Plans (`subscription_plans` + `subscription_requests`):**
  * Create `public.subscription_plans` (`code` PK in `('1m','3m','6m','1y')`, `name_ar`, `duration_days` in `(30,90,180,365)`, `price_egp` in `(500,1350,2400,4200)`, `is_active`, `sort_order`). Enable RLS (`ENABLE ROW LEVEL SECURITY`) with a `SELECT` policy for `authenticated` (`GRANT SELECT TO authenticated`; no admin `UPDATE` policy in Phase 1). Seed `'1m'` with `is_active = true` and `'3m'`, `'6m'`, `'1y'` with **`is_active = false`** until Stage 4 `admin-app` deploys, preventing legacy `30`-day approvals on multi-month receipts during staggered rollout.
  * Add nullable columns `plan_code text REFERENCES public.subscription_plans(code)`, `requested_days integer`, and `expected_amount_egp integer` on `public.subscription_requests` (preserving historical rows). A `BEFORE INSERT` trigger requires `NEW.plan_code IS NOT NULL` matching an `is_active = true` plan (raising an exception otherwise) and populates `requested_days` and `expected_amount_egp` server-side. Tighten `"Technician submits own renewal request"` `INSERT` RLS to include `(select public.has_technician_exclusive_role())` and `(select public.is_email_verified())`.
  * Update `approve_subscription_request(p_request_id uuid, p_days integer DEFAULT NULL, p_admin_note text DEFAULT NULL)` to resolve `COALESCE(p_days, v_req.requested_days, 30)` and raise `'Admin note is required when overriding subscription plan days'` whenever `p_days IS NOT NULL AND p_days IS DISTINCT FROM v_req.requested_days` and `NULLIF(trim(p_admin_note), '') IS NULL`.
* **Daily-Bucketed Engagement Stats (`technician_daily_stats`):**
  * Create `public.technician_daily_stats` (`technician_id uuid REFERENCES public.technicians(id) ON DELETE CASCADE`, `stat_date date` defaulting to `(now() AT TIME ZONE 'Africa/Cairo')::date`, PK `(technician_id, stat_date)`, `views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0)`, `call_clicks integer NOT NULL DEFAULT 0 CHECK (call_clicks >= 0)`, `whatsapp_clicks integer NOT NULL DEFAULT 0 CHECK (whatsapp_clicks >= 0)`).
  * Enable RLS (`REVOKE ALL FROM PUBLIC`, `GRANT SELECT TO authenticated`) allowing `SELECT` only via `is_own_technician(technician_id)` or `is_admin()`.
  * Store a server-shared `TRACKING_SECRET` inside a private-schema config table (`REVOKE ALL`) and create `track_technician_event(p_technician_id uuid, p_event_type text, p_tracking_secret text) RETURNS void` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, `GRANT EXECUTE TO anon, authenticated`). It validates `p_tracking_secret`, rejects invalid `p_event_type` (`'profile_view' | 'phone_click' | 'whatsapp_click'`), checks `EXISTS (SELECT 1 FROM public.public_technicians pt WHERE pt.id = p_technician_id)` (no-op if not publicly visible), and atomically upserts `(technician_id, stat_date)`.
  * Add `admin_get_overview_engagement()` (`RETURNS TABLE (total_views_30d bigint, total_contact_clicks_30d bigint)`) and `admin_list_technician_stats()` (`RETURNS TABLE (technician_id uuid, views_30d bigint, contact_clicks_30d bigint, total_views bigint, total_contact_clicks bigint)`) (`SECURITY DEFINER`, `is_admin()`, `SET search_path = public, pg_temp`) so `admin-app` avoids PostgREST's `1,000`-row truncation.
* **Storage Quotas & `DELETE` Policies:**
  * Lower `file_size_limit` in `storage.buckets` to `512000` bytes (`500KB`) for `id-cards` and `avatars`, and `768000` bytes (`750KB`) for `receipts`.
  * Add scoped `DELETE` policies on `storage.objects`:
    * For `id-cards`, allow `public.is_admin()` OR folder owner matching `(select public.has_technician_exclusive_role())` when `NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = (select auth.uid()) AND t.id_card_path = name)`. This protects the currently active `id_card_path` during `'pending'` and `'approved'` review while permitting both pre-insert onboarding rollbacks and post-update deletion of the previous rejected file after `id_card_path` switches to `{userId}/id-card-{timestamp}.jpg`.
    * For `receipts`, allow `public.is_admin()` OR folder owner matching `(select public.has_technician_exclusive_role())` when no `public.subscription_requests` row references the object path (`receipt_path = name`).
* **Admin Guarded RPCs (`is_verified`, Reminders, Unclaimed Delete):**
  * `admin_set_technician_verified(p_technician_id uuid, p_is_verified boolean) RETURNS void` (`SECURITY DEFINER`, `is_admin()`).
  * `admin_mark_expiry_reminded(p_technician_id uuid) RETURNS void` (`SECURITY DEFINER`, `is_admin()`, stamps `last_expiry_reminder_at = now()`).
  * `admin_delete_unclaimed_technician(p_technician_id uuid) RETURNS jsonb` (`SECURITY DEFINER`, `is_admin()`, locks row `FOR UPDATE`, raises `'Cannot delete self-registered technician'` if `user_id IS NOT NULL`, evaluates `was_publicly_visible` across all 5 `public_technicians` predicates, deletes the row, and returns `{ avatar_url, category_slug, was_publicly_visible }`).

### 2. `client-app` Architecture (Port `3000` — Stage 2)

* **ISR-Safe Engagement Tracking & `GA4`:**
  * Keep all public directory routes, `layout.tsx`, `public_technicians` queries, and `public/sw.js` free of `cookies()` and `headers()`.
  * Mount a client-only `GA4` script (`next/script`, `afterInteractive`) in `src/app/layout.tsx` gated by `NEXT_PUBLIC_GA_MEASUREMENT_ID`, and disclose analytics in `src/features/legal/data.ts`.
  * Create `POST /api/track` (`src/app/api/track/route.ts`) using stateless `createPublicClient()`. It enforces same-origin `Origin` / `Referer` validation against `client-app`'s configured host/origin (`403` on cross-origin requests), validates JSON `{ technicianId, eventType }` (`400` on invalid payload), returns `204` early on known crawler/headless User-Agents, and invokes `track_technician_event` passing `process.env.TRACKING_SECRET` (`204` on success, `500` if `TRACKING_SECRET` is unset). No per-instance in-memory rate-limit map is used (relying on Cloudflare free-tier Rate Limiting at the edge).
  * Mount `TechnicianTracker` inside `TechnicianProfileView.tsx` and wrap `tel:` / `wa.me/` anchors with `TrackedContactLink` across `TechnicianContactCard`, `StickyProfileBar` (adding `technicianId`), and `TechnicianCard`. Tracking calls `navigator.sendBeacon` (fallback `fetch(..., { keepalive: true })`) from the client handler, deduplicated in `sessionStorage` per technician, event channel, and `Africa/Cairo` date, and skipped when the technician self-preview flag (`?src=tech_preview`) is present.
* **`is_verified` Badge, `"موثق فقط"` Filter & Sorting:**
  * Include `is_verified` in `PUBLIC_TECHNICIAN_FIELDS` and `fetchSearchModalData` (replacing hardcoded `verified: true` with `t.is_verified` and adding `CACHE_TAGS.homeFeatured` to its tag list).
  * Render the `"موثق"` (`ShieldCheck`) badge on `TechnicianCard`, `TechnicianProfileView`, `CompactRelatedTechnicians` (upgrading `<Check />` to `<ShieldCheck />`), `SearchResultRow`, and `TechnicianContactCard` strictly when `is_verified === true`. Align unconditional `"موثق"` / `"الموثوقين"` directory and metadata copy across `HomeHero`, `HomeCategoriesSection`, `HomeTechniciansSection`, `CategoryCard`, `CategoryHeader`, `seo.ts`, `constants.ts`, `app/layout.tsx`, `app/technicians/[id]/page.tsx`, `app/categories/page.tsx`, `app/categories/[slug]/page.tsx`, `app/search/page.tsx`, and `SearchResults` so unverified approved technicians are described as approved members (`"فني معتمد"`) while `"موثق"` is reserved for `is_verified = true` (gating `"والموثق"` in `generateMetadata` on `technician.is_verified`).
  * Add `"موثق فقط"` (`?verified=1` / `verifiedOnly`) across `CategoryFiltersModal`, `CategoryTechniciansView`, `SearchSidebar` (desktop), `SearchFilters` (mobile/chips), `SearchHeader` (preserving `verified` on submit), `SearchResults` (`hasFilters` & `Pagination`), `buildSearchUrl`, `getCategoryTechnicians` (including `verifiedOnly` in `cachedQuery` `keyParts`), and `searchPublicTechnicians` (including `verifiedOnly` in `cachedQuery` `keyParts`).
  * Enforce explicit `ORDER BY` rules: `rating` sorts `(avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC)`; `recent`, `fetchHomeFeaturedTechnicians`, and `getRelatedPublicTechnicians` sort `(is_verified DESC, created_at DESC, id DESC)`; `name` sorts `(full_name ASC, is_verified DESC, id DESC)` across both SQL queries (`runCategoryTechniciansQuery`, `search/queries.ts`) and JS comparators (`sortCategoryTechnicians`).

### 3. `technician-app` Architecture (Port `3002` — Stage 3)

* **Scaffold & Auth Isolation:**
  * Initialize Next.js `16.4.6` / React `19.3.0` / Tailwind CSS v4 matching `admin-app/package.json` dependencies (including `@radix-ui/*`, `browser-image-compression`, `lucide-react`, `@supabase/ssr`, `@supabase/supabase-js`), `experimental.serverActions.bodySizeLimit: "6mb"` (matching `admin-app` headroom for Server Action FormData), `src/proxy.ts` (Next.js 16+ proxy convention replacing `middleware.ts`, protecting `/onboarding` and `/dashboard` via `getUser()` with `sb-tech-auth`), and `signOut({ scope: "local" })`.
  * `features/auth/`: `/login` (Google Sign-In primary + Email/Password with Turnstile/hCaptcha + 60s resend cooldown + Google OAuth fallback on SMTP errors), `/auth/callback`, `/auth/confirm`, `/forgot-password`, `/reset-password`, `/auth/signout`, and `server-guard.ts` enforcing `is_email_verified()` and `role === 'technician' || role === null` from `get_my_account_role()`. When an `'admin'` or `'client'` account signs in, `RoleConflictCard` displays the signed-in email, explains the role lock in Arabic, and provides a one-click `signOut({ scope: "local" })` button to switch accounts.
* **`features/onboarding/`:**
  * `/onboarding`: 3-point static privacy notice above the National ID uploader (front ID only, private to admin review, locked post-approval), single `area_id`, `category_id`, `11`-digit `01[0125]` phone and `12`-digit `201[0125]` WhatsApp validation (reusing `admin-app/src/lib/utils.ts` sanitizers), optional avatar, and `< 400KB` client compression + HEIC rejection (reusing `admin-app/src/lib/storage.ts` parameters) submitted via Server Actions with server-side magic-byte checks and storage rollback on DB insert failure. No duplicate phone check.
* **`features/dashboard/`:**
  * **5-Condition Visibility Card:** Joins `categories(name, is_active)` and `areas(name, is_active)` to verify all five `public_technicians` predicates with deterministic precedence (`verification_status === 'rejected'` -> `verification_status === 'pending'` -> `is_active === false` -> `subscription_ends_at === null || subscription_ends_at <= now()` -> `category/area inactive` -> `'visible'`), displaying one remediation CTA plus a separate `"شارة موثق"` status badge (`is_verified`) and rejected ID re-upload flow (updating `id_card_path` to `{userId}/id-card-{timestamp}.jpg` first so `protect_technician_fields()` resets status to `'pending'`, then deleting the old rejected file under the unreferenced-object `DELETE` policy).
  * **Gated Share Link & Self-Service Reminder:** Active `"مشاركة صفحتي"` (clean `${CLIENT_APP_URL}/technicians/${id}` URL via Web Share / WhatsApp / Copy, disabled when hidden to prevent 404 sharing), separate `"معاينة صفحتي"` self-preview link carrying `?src=tech_preview`, and an optional `.ics` calendar reminder (`DTSTART` = `subscription_ends_at - 3 days`, linking `/dashboard`).
  * **Softened Engagement Summary:** Reads 30-day and all-time sums from `technician_daily_stats`. When the 30-day sum (`views_count + call_clicks + whatsapp_clicks`) is `< 5`, hides individual counters and displays profile-completion/sharing tips; at `>= 5`, displays all three counters (`views`, `call_clicks`, `whatsapp_clicks`).
  * **Read-Only Reviews & WhatsApp Report:** Reads `public_technician_reviews` (no client PII) and renders `"الإبلاغ عن تقييم"` opening a prefilled `wa.me/` message to `ADMIN_WHATSAPP_NUMBER` (resolved in `src/lib/constants.ts` via `process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "201019979315"`) containing `technician_id`, `review_id`, and reviewer name.
  * **Restricted Edit & Revalidation:** Edits `phone`, `whatsapp`, `bio`, `avatar_url` (UUID/timestamped path with `cacheControl: "31536000"` and previous avatar cleanup), and `area_id` (displaying locked `full_name` and `category_id` read-only) via Server Action, calling non-blocking `revalidateClientTags` (`[technician:<id>, category:<slug>, home:featured]` only) when publicly visible.
  * **4-Tier Plan Renewal:** Displays active `subscription_plans` (`500 / 1,350 / 2,400 / 4,200` EGP), copyable wallet numbers from `constants.ts` / env configuration, prefilled WhatsApp renewal, and Server Action receipt upload (`{userId}/receipt-{timestamp}.jpg`) gated by `idx_one_pending_per_technician`.

### 4. `admin-app` Architecture (Port `3001` — Stage 4)

* **Expiring-Soon (`<= 5` days) Queue (`features/technicians/`):**
  * Add `?tab=expiring` (`"قارب على الانتهاء (≤ 5 أيام)"`) in `TechniciansManager` (matching `verification_status = 'approved'`, `is_active = true`, `subscription_ends_at > now()`, `subscription_ends_at <= now() + interval '5 days'`, `has_pending_receipt = false`). Align the `"أوشك"` row badge threshold in `TechniciansTable` / `TechniciansCards` to `<= 5` days.
  * Display a static warning banner recommending `3–5` manual WhatsApp reminders/day, badge `user_id IS NULL` rows, reuse `formatEgyptianWhatsAppUrl(whatsapp, reminderMessage)` (including technician name and remaining days) across table/cards, and persist `last_expiry_reminder_at` via `"تم التذكير"` (`admin_mark_expiry_reminded`).
* **Engagement Stats Visibility (`features/technicians/` & `features/overview/`):**
  * Call `admin_get_overview_engagement()` for `OverviewCards` (`totalViews30d`, `totalContactClicks30d`, plus `expiringSoonCount` linking to `/technicians?tab=expiring`) and `admin_list_technician_stats()` for `TechnicianEngagementModal` (opened from technician rows).
* **Plan-Aware Subscription Approvals (`features/subscriptions/`):**
  * Display `plan_code`, `requested_days`, and `expected_amount_egp` beside the receipt Signed URL, default `approveSubscriptionRequestAction` `days` to `null` (resolving `requested_days` server-side while supporting `[30, 90, 180, 365]` manual overrides requiring `admin_note`), and align `ExtendSubscriptionModal` / `SubscriptionDaysPicker` presets to a 4-button grid (`30` شهر / `90` 3 أشهر / `180` 6 أشهر / `365` سنة).
* **Manual `is_verified` Toggle & Guarded `user_id IS NULL` Deletion (`features/technicians/`):**
  * Add `toggleTechnicianVerifiedAction` calling `admin_set_technician_verified` + `revalidateClientTags(buildTechnicianCacheTags(id, categorySlug, { includeCategoriesTaxonomy: false }))` (leaving `admin-app/src/lib/cache-tags.ts` unchanged so `subscriptions/actions.ts` preserves its default `includeCategoriesTaxonomy = true`).
  * Flag duplicate phone/WhatsApp matches across all rows by normalizing both `phone` (`01xxxxxxxxx`) and `whatsapp` (`201xxxxxxxxx`) into a single canonical `11`-digit `01xxxxxxxxx` format (stripping leading country code `2` from `201...` before cross-field comparison), and expose a Delete action strictly on `user_id IS NULL` rows opening `ConfirmDeleteUnclaimedModal` (`reviews_count`, remaining active days), calling `admin_delete_unclaimed_technician`, removing `avatars` objects, and invoking `revalidateClientTags(buildTechnicianCacheTags(id, categorySlug, { includeCategoriesTaxonomy: wasPubliclyVisible }))`.

--------------------------------------------------------------------------------

## Alternatives Considered

### 1. Coupling Public `"موثق"` Badge to `verification_status = 'approved'` vs. Decoupled `is_verified` Flag
* **Alternative A — Coupled to `verification_status = 'approved'`:**
  * **Pros:** Zero schema migrations, no extra toggle in `admin-app`, and no changes across `client-app` card/search components.
  * **Cons:** Every technician admitted to the directory automatically displays `"موثق"`, preventing independent manual vetting or a `"موثق فقط"` filter without revoking directory visibility for ID-approved technicians.
* **Selected:** Add `is_verified boolean NOT NULL DEFAULT false` on `public.technicians`, locked against technician edits in `protect_technician_fields()`, toggled manually by admins in `admin-app`, and surfaced through `public_technicians`.

### 2. Engagement Tracking Storage (`technician_daily_stats` vs. Raw Event Log vs. `GA4`-Only vs. Scalar Columns)
* **Alternative A — Raw Per-Click Event Log (`technician_events`):**
  * **Pros:** Captures per-event timestamps and user-agent metadata.
  * **Cons:** Unbounded row growth on the Supabase `500MB` free tier and periodic cleanup overhead.
* **Alternative B — Scalar Counters Directly on `public.technicians`:**
  * **Pros:** Single table with no new join or date key.
  * **Cons:** Mutating `technicians` on every click fires `trg_technicians_updated_at`, causes row-lock contention, and loses 30-day window granularity.
* **Alternative C — `GA4`-Only Without Postgres Counters:**
  * **Pros:** Zero database writes and minimal `client-app` changes.
  * **Cons:** Provides no in-portal engagement counters inside `technician-app` `/dashboard` or per-technician metrics in `admin-app`, and drops `~20–40%` of visits under ad-blockers.
* **Selected:** Daily-bucketed `technician_daily_stats(technician_id, stat_date)` updated via `SECURITY DEFINER` RPC from `POST /api/track`, paired with `GA4`.

### 3. Review Reporting (`review_reports` Table vs. Reusing `contact_messages` vs. Prefilled WhatsApp Link)
* **Alternative A — Dedicated `review_reports` Table & Admin Moderation Queue:**
  * **Pros:** Structured in-app report statuses and database duplicate-report limits.
  * **Cons:** Adds a new table, RLS policies, spam guards, and extra admin UI before review volume justifies it.
* **Alternative B — Reusing `contact_messages`:**
  * **Pros:** No new table.
  * **Cons:** Mixes guest contact inquiries with internal moderation references (`review_id`, `technician_id`) and complicates `/messages` triage.
* **Selected (Phase 1):** Prefilled WhatsApp link (`"الإبلاغ عن تقييم"`) pointing to Admin, resolved via existing `admin-app` `/reviews` controls; `review_reports` deferred to Phase 2.

### 4. Duplicate `user_id IS NULL` Cleanup (Unrestricted Delete vs. Atomic Merge RPC vs. Guarded Delete)
* **Alternative A — Unrestricted Hard-Delete for Any Technician:**
  * **Pros:** Single delete flow for all records.
  * **Cons:** Deleting `user_id IS NOT NULL` rows cascades to payment history and reviews without deleting `auth.users` (since `SUPABASE_SERVICE_ROLE_KEY` is prohibited in `admin-app`), allowing immediate re-onboarding.
* **Alternative B — Atomic Claim/Merge RPC (`admin_merge_seeded_technician`):**
  * **Pros:** Preserves historical reviews and bookmarked URLs by transferring `user_id` onto the seeded row.
  * **Cons:** Introduces multi-step row-merging edge cases (trial overlap, conflicting edits, file ownership migration) deferred out of Phase 1 scope.
* **Selected:** Guarded `admin_delete_unclaimed_technician` restricted strictly to `user_id IS NULL`, preceded by an impact-warning modal (`reviews_count` and remaining active days) and `avatars` cleanup; self-registered accounts use `is_active = false` only.

### 5. Subscription Plans (`subscription_plans` + Snapshot vs. Free-Text Note)
* **Alternative A — Free-Text `note` Only:**
  * **Pros:** Zero schema changes on `subscription_requests`.
  * **Cons:** High risk of price/duration mismatch when admins manually enter `p_days` during receipt review across `1m / 3m / 6m / 1y` tiers.
* **Selected:** Seeded `subscription_plans` table (`500 / 1,350 / 2,400 / 4,200` EGP) with server-populated snapshots (`plan_code`, `requested_days`, `expected_amount_egp`) on `subscription_requests` and optional admin day override with required note.

### 6. Client Push Notifications & Paid Messaging APIs vs. Free-Tier Channels
* **Alternative A — Client Web Push & Automated WhatsApp Business API:**
  * **Pros:** Automated push reminders on mobile and desktop.
  * **Cons:** Violates the `$0` ongoing paid external services limit (WhatsApp Business API pricing), faces iOS PWA install barriers for Web Push, and risks guest notification fatigue.
* **Selected:** Drop client Web Push completely, use a manual `<= 5` days WhatsApp queue with daily limit warnings, and use free custom SMTP (`Resend`/`Brevo` free tier) for auth emails.

--------------------------------------------------------------------------------

## Risks & Mitigations

* **Direct `anon` RPC & Unauthenticated `POST /api/track` Inflation:** Exposing an unguarded `anon` RPC lets scripts bypass `/api/track` via `NEXT_PUBLIC_SUPABASE_ANON_KEY`, while an unguarded public `/api/track` endpoint allows scripts with normal User-Agents to bypass browser `sessionStorage`. **Mitigation:** Require server-only `TRACKING_SECRET` inside `track_technician_event`, enforce same-origin `Origin` / `Referer` validation (`403` on cross-origin requests) in `POST /api/track`, and configure a `$0` Cloudflare free-tier Rate Limiting rule on `/api/track` at the edge.
* **Shared Free-Tier SMTP Exhaustion (`100–300` emails/day):** `client-app` and `technician-app` share one Supabase Auth quota; signup/reset bot traffic could exhaust daily limits and stall the `>= 60%` onboarding KPI. **Mitigation:** Enable Supabase Auth Turnstile/hCaptcha bot protection on email forms across both apps, enforce a `>= 60s` resend cooldown, and surface Google OAuth as an instant fallback banner on SMTP delivery errors.
* **Free-Tier Postgres (`500MB`), Storage (`2GB`) & `1,000`-Row / `2MB` Cache Ceilings:** Raw event logs or uncompressed 5MB images exhaust free storage, while direct `technician_daily_stats` queries hit PostgREST's `1,000`-row cap. **Mitigation:** Daily rollup table (`<= 1` row/active technician/day), `< 400KB` client compression + `500KB`/`750KB` bucket caps, and SQL aggregation RPCs (`admin_get_overview_engagement`, `admin_list_technician_stats`); monitor `fetchSearchModalData` (`limit 1000`) and `unstable_cache` (`2MB` cap) as directory volume grows past several hundred technicians.
* **Passive Subscription Expiry Cache Window (`<= 24h`):** Time-based expiry emits no write webhook, so expired technicians can remain visible in `client-app` ISR cache for up to `24h` (and `track_technician_event` ignores hits once expired). **Mitigation:** Accepted `<= 24h` TTL bound per `docs/CACHING.md` (`revalidate: 86400`), paired with explicit admin reminders `<= 5` days prior to expiry.
* **Personal WhatsApp Account Throttling & `REVALIDATION_SECRET` Drift:** Sending >5 identical manual WhatsApp messages/day risks personal-number throttling, and mismatched `REVALIDATION_SECRET` across 3 deployments causes `/api/revalidate` HTTP `500` until the `24h` TTL expires. **Mitigation:** Enforce `last_expiry_reminder_at` tracking + daily cap warning banner in `admin-app`, and verify shared `REVALIDATION_SECRET` + `CLIENT_APP_URL` across all deployment environments.
* **Pre-Insert Browser Close Orphan Files:** If a user uploads to `id-cards` or `receipts` and closes the tab before the Server Action inserts the DB row, the object remains in Storage. **Mitigation:** Because Server Actions receive compressed `< 400KB` files and upload directly before DB insert in one request window, browser-close orphans are rare, and unreferenced-path `DELETE` policies handle rollback on DB failure; periodic admin review of unreferenced files stays lightweight under `2GB`.

--------------------------------------------------------------------------------

## Non-Functional Requirements

* **Security & Privacy:**
  * Strict `1 Account = 1 Role` isolation enforced via `has_technician_exclusive_role()`, `get_my_account_role()`, isolated cookie `sb-tech-auth`, and `signOut({ scope: "local" })`.
  * `is_email_verified()` and `is_verified = false AND last_expiry_reminder_at IS NULL` enforced on `technicians` `INSERT` RLS; `full_name`, `category_id`, `id_card_path` (when `'approved'`), `last_expiry_reminder_at`, and `is_verified` locked in `protect_technician_fields()`.
  * Private Storage buckets (`id-cards` `500KB`, `receipts` `750KB`) accessed only via short-lived Signed URLs and scoped `DELETE` policies; no `SUPABASE_SERVICE_ROLE_KEY` in any Next.js app.
* **Performance & Latency:**
  * `client-app` public directory routes and `layout.tsx` stay cookie-free (`createPublicClient()` + `cachedQuery` ISR). Tracking uses `navigator.sendBeacon` / `keepalive` (`sessionStorage` deduplicated per Cairo day), and `GA4` loads client-side (`afterInteractive`).
  * Browser-side image compression targets `< 400KB` (`admin-app/src/lib/storage.ts` parity), reducing upload payload size over 3G/4G mobile connections.
  * `technician_daily_stats` bounds analytics growth to at most one row per active technician per day.
* **Rollout & Backward Compatibility:**
  * Execute strictly bottom-up across isolated stages: Stage 0 (Docs) -> Stage 1 (Additive DB migration `013` with nullable `subscription_requests` plan columns, `DEFAULT false` `is_verified`, and `is_active = false` for `3m/6m/1y` plans) -> Stage 2 (`client-app`) -> Stage 3 (`technician-app`) -> Stage 4 (`admin-app`, followed by migration `014` enabling `3m/6m/1y` plans).
  * Each stage passes `npm run lint`, `npm run build`, RLS/advisor checks, and targeted E2E smoke tests before proceeding; `GA4` is gated on `NEXT_PUBLIC_GA_MEASUREMENT_ID` so unset environments degrade safely.

## Additional Resources

* [SPEC.md](../SPEC.md)
* [SCHEMA.sql](../SCHEMA.sql)
* [DESIGN.md](../DESIGN.md)
* [CACHING.md](../CACHING.md)
* [AGENTS.md](../../AGENTS.md)

## Future Improvements (Phase 2)

* **Technician Work Gallery / Portfolio:** Allow approved technicians to upload up to 4–6 compressed project photos with dedicated Storage bucket/moderation controls and display on `/technicians/[id]`.
* **Dedicated `review_reports` Table & Admin Queue:** Replace the Phase 1 WhatsApp report link with structured in-app reporting, duplicate-report locks, and resolution tracking inside `admin-app`.
* **Admin Claim/Merge Flow for Seeded Technicians:** Optional `admin_merge_seeded_technician` RPC to transfer historical reviews from `user_id IS NULL` records to new self-registered accounts when review preservation is needed.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Stage 0 — Documentation Reconciliation
* `docs/SPEC.md` (Modify): Update for `is_verified` decoupling + `"موثق فقط"` filter, 4-tier subscription plans (`500 / 1,350 / 2,400 / 4,200` EGP), engagement stats (`< 5` threshold), `GA4`, WhatsApp review reporting, guarded `user_id IS NULL` hard-delete, and Phase 2 deferral of Work Gallery and `review_reports`.
* `docs/SCHEMA.sql` (Modify): Sync baseline with migrations `010–012` and Stage 1 (`013–014`) schema, views, triggers, RLS, RPCs, and storage policies.
* `docs/DESIGN.md` (Modify): Align UI specs with v2 Pagination (`PAGE_SIZE={12}`), 7-link admin sidebar, 5-condition visibility card, `"موثق"` badge decoupling, `< 400KB` compressed upload / `500KB` bucket limits, and `shadcn/ui` tokens.
* `docs/CACHING.md` (Modify): Add `technician-app` as a `/api/revalidate` producer, document `SearchModal` `home:featured` tagging, enforce zero `taxonomy:areas` invalidation on single-technician mutations while restricting `taxonomy:categories` invalidation strictly to visibility or category-count changes, and remove Work Gallery references.
* `AGENTS.md` (Modify): Register all `technician-app` auth routes (`/login`, `/auth/callback`, `/auth/confirm`, `/forgot-password`, `/reset-password`, `/auth/signout`), `POST /api/track` ISR rules, and `REVALIDATION_SECRET` + `CLIENT_APP_URL` usage in `technician-app`.
* `concepts_brief.md` (Modify): Update root monorepo summary from pre-v2 Zero-Auth notes to current v2 + Phase 1 architecture.

### Stage 1 — Database & Storage Migration (`supabase/`)
* `supabase/migrations/013_technician_lifecycle_plans_tracking_verified.sql` (Create):
  * Add `is_verified boolean NOT NULL DEFAULT false` and `last_expiry_reminder_at timestamptz NULL` on `public.technicians`; update `public.public_technicians` via `CREATE OR REPLACE VIEW` appending `t.is_verified` as the 18th column after `category_slug`; `DROP INDEX IF EXISTS public.idx_technicians_category_rating_sort` and create `public.idx_technicians_category_rating_sort` on `(category_id, avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC) WHERE verification_status = 'approved' AND is_active = true`.
  * Update `protect_technician_fields()` to block non-admin edits to `is_verified` and `last_expiry_reminder_at` unconditionally, and to `full_name`, `category_id`, and `id_card_path` once `OLD.verification_status = 'approved'`; update `"Technician creates own profile"` `INSERT` RLS to include `(select public.is_email_verified()) AND is_verified = false AND last_expiry_reminder_at IS NULL`.
  * Create `public.subscription_plans` with `ENABLE ROW LEVEL SECURITY`, `SELECT` policy for `authenticated`, and seed rows (`'1m'`/30/500/`is_active=true`; `'3m'`/90/1350/`is_active=false`; `'6m'`/180/2400/`is_active=false`; `'1y'`/365/4200/`is_active=false`). Add nullable `plan_code text REFERENCES public.subscription_plans(code)`, `requested_days integer`, and `expected_amount_egp integer` on `public.subscription_requests` with a `BEFORE INSERT` trigger rejecting `NULL` or `is_active = false` `plan_code` and populating `requested_days`/`expected_amount_egp`; update `"Technician submits own renewal request"` RLS to require `(select public.has_technician_exclusive_role())` and `(select public.is_email_verified())`; update `approve_subscription_request(p_request_id uuid, p_days integer DEFAULT NULL, p_admin_note text DEFAULT NULL)` to resolve `COALESCE(p_days, v_req.requested_days, 30)` and raise `'Admin note is required when overriding subscription plan days'` whenever `p_days IS NOT NULL AND p_days IS DISTINCT FROM v_req.requested_days` and `NULLIF(trim(p_admin_note), '') IS NULL`.
  * Create `public.technician_daily_stats` (`technician_id uuid REFERENCES public.technicians(id) ON DELETE CASCADE`, `stat_date date` defaulting to `(now() AT TIME ZONE 'Africa/Cairo')::date`, PK `(technician_id, stat_date)`, `views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0)`, `call_clicks integer NOT NULL DEFAULT 0 CHECK (call_clicks >= 0)`, `whatsapp_clicks integer NOT NULL DEFAULT 0 CHECK (whatsapp_clicks >= 0)`), `ENABLE ROW LEVEL SECURITY`, `REVOKE ALL FROM PUBLIC`, `GRANT SELECT TO authenticated`, and `SELECT` RLS (`is_own_technician` / `is_admin()`). Create private-schema config storage for `TRACKING_SECRET`, `track_technician_event(p_technician_id uuid, p_event_type text, p_tracking_secret text) RETURNS void`, `admin_get_overview_engagement() RETURNS TABLE (total_views_30d bigint, total_contact_clicks_30d bigint)`, and `admin_list_technician_stats() RETURNS TABLE (technician_id uuid, views_30d bigint, contact_clicks_30d bigint, total_views bigint, total_contact_clicks bigint)`.
  * Set `storage.buckets` `file_size_limit` to `512000` bytes (`id-cards`, `avatars`) and `768000` bytes (`receipts`); add scoped `DELETE` storage policies: on `id-cards` allow `public.is_admin()` OR folder owner matching `(select public.has_technician_exclusive_role())` when `NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = (select auth.uid()) AND t.id_card_path = name)`, and on `receipts` allow `public.is_admin()` OR folder owner matching `(select public.has_technician_exclusive_role())` when `NOT EXISTS (SELECT 1 FROM public.subscription_requests sr WHERE sr.receipt_path = name)`; create `admin_set_technician_verified(p_technician_id uuid, p_is_verified boolean) RETURNS void`, `admin_mark_expiry_reminded(p_technician_id uuid) RETURNS void`, and `admin_delete_unclaimed_technician(p_technician_id uuid) RETURNS jsonb` (`user_id IS NULL` only).
* `supabase/migrations/014_activate_multi_tier_plans.sql` (Create — applied after Stage 4 `admin-app` deploys):
  * Flip `'3m'`, `'6m'`, and `'1y'` in `public.subscription_plans` to `is_active = true`.

### Stage 2 — `client-app/` (Port `3000`)
* `client-app/.env.example` (Modify): Document `NEXT_PUBLIC_GA_MEASUREMENT_ID` and server-only `TRACKING_SECRET`.
* `client-app/src/app/layout.tsx` (Modify): Mount client-only `GA4` script (`next/script`, `afterInteractive`) when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set, with zero server `cookies()`, and update metadata description copy (`"الحرفيين المعتمدين"` instead of `"الحرفيين الموثوقين"`).
* `client-app/src/lib/constants.ts` (Modify): Update `APP_DESCRIPTION` copy from `"الفنيين الموثوقين"` to `"الفنيين المعتمدين"`.
* `client-app/src/features/legal/data.ts` (Modify): Disclose `GA4` and anonymized daily view/click metrics in `privacyPolicy`.
* `client-app/src/app/api/track/route.ts` (Create): Stateless `POST` route enforcing same-origin `Origin` / `Referer` validation (`403` on cross-origin requests), validating `{ technicianId, eventType }` (`400` invalid), ignoring bot User-Agents (`204`), and invoking `track_technician_event` with `process.env.TRACKING_SECRET` (`204` success, `500` if `TRACKING_SECRET` unset).
* `client-app/src/features/technicians/types.ts` (Modify): Add `is_verified: boolean` to `PublicTechnician`.
* `client-app/src/features/technicians/queries.ts` (Modify): Add `is_verified` to `PUBLIC_TECHNICIAN_FIELDS` and sort `getRelatedPublicTechnicians` by `(is_verified DESC, created_at DESC, id DESC)`.
* `client-app/src/features/technicians/components/TechnicianTracker.tsx` (Create): Client Island firing `profile_view` beacon deduplicated in `sessionStorage` (`track:<id>:profile_view:<CairoDate>`), skipping `?src=tech_preview`.
* `client-app/src/features/technicians/components/TrackedContactLink.tsx` (Create): Client anchor wrapper firing `phone_click` / `whatsapp_click` via `navigator.sendBeacon` (fallback `keepalive`) with `sessionStorage` Cairo-day deduplication.
* `client-app/src/features/technicians/components/index.ts` (Modify): Export `TechnicianTracker` and `TrackedContactLink`.
* `client-app/src/features/technicians/components/TechnicianCard.tsx` (Modify): Gate `"موثق"` (`ShieldCheck`) strictly on `is_verified === true` and wrap `tel:` / `wa.me/` links in `TrackedContactLink`.
* `client-app/src/features/technicians/components/TechnicianProfileView.tsx` (Modify): Mount `TechnicianTracker`, gate `"موثق"` badge strictly on `is_verified === true`, and align subtitle copy.
* `client-app/src/features/technicians/components/CompactRelatedTechnicians.tsx` (Modify): Upgrade `<Check />` to `<ShieldCheck />` gated strictly on `is_verified === true`.
* `client-app/src/features/technicians/components/TechnicianContactCard.tsx` (Modify): Gate `"موثق"` badge on `is_verified === true` and wrap `tel:` / `wa.me/` links in `TrackedContactLink`.
* `client-app/src/features/technicians/components/StickyProfileBar.tsx` (Modify): Accept `technicianId` prop and wrap `tel:` / `wa.me/` links in `TrackedContactLink`.
* `client-app/src/features/home/queries.ts` (Modify): Sort `fetchHomeFeaturedTechnicians` by `(is_verified DESC, created_at DESC, id DESC)`.
* `client-app/src/features/home/components/HomeHero.tsx`, `client-app/src/features/home/components/HomeCategoriesSection.tsx`, `client-app/src/features/home/components/HomeTechniciansSection.tsx`, `client-app/src/lib/seo.ts`, `client-app/src/app/categories/page.tsx`, `client-app/src/app/technicians/[id]/page.tsx` (Modify): Replace unconditional `"موثق"` / `"الموثقين"` / `"الموثوقين"` directory copy with `"معتمد"`, and gate `"والموثق"` in `generateMetadata` on `technician.is_verified`.
* `client-app/src/features/categories/queries.ts` (Modify): Add `verifiedOnly?: boolean` to `getCategoryTechnicians` and `keyParts`, filter `.eq("is_verified", true)` when enabled, and update `runCategoryTechniciansQuery` sorting (`rating`: `avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC`; `recent`: `is_verified DESC, created_at DESC, id DESC`).
* `client-app/src/features/categories/utils.ts` (Modify): Update `sortCategoryTechnicians` to mirror exact `rating` and `recent` `is_verified` tie-breaker/priority sorting.
* `client-app/src/features/categories/components/CategoryVerifiedToggle.tsx` (Create): Extracted `"موثق فقط"` toggle component keeping `CategoryTechniciansView.tsx` `<= 300` lines.
* `client-app/src/features/categories/components/CategoryCard.tsx`, `client-app/src/features/categories/components/CategoryTechniciansView.tsx`, `client-app/src/features/categories/components/CategoryFiltersModal.tsx`, `client-app/src/features/categories/components/CategoryHeader.tsx`, `client-app/src/app/categories/[slug]/page.tsx` (Modify): Wire `?verified=1` (`verifiedOnly`), `buildFilterUrl`, `activeFilterCount`, `CategoryVerifiedToggle`, and replace `"صنايعي موثّق"` / `"موثق"` header/card copy with `"معتمد"`.
* `client-app/src/features/search/types.ts`, `client-app/src/features/search/queries.ts`, `client-app/src/features/search/utils.ts`, `client-app/src/features/search/lib/search-engine.ts` (Modify): Replace hardcoded `verified: true` in `fetchSearchModalData` with `t.is_verified` and add `CACHE_TAGS.homeFeatured`; add `verifiedOnly` to `searchPublicTechnicians` + `keyParts`, `buildSearchUrl`, `client-app/src/features/search/lib/search-engine.ts`, and `ORDER BY` rules (`name`: `full_name ASC, is_verified DESC, id DESC`).
* `client-app/src/features/search/components/SearchVerifiedToggle.tsx` (Create): Extracted `"موثق فقط"` filter control keeping `SearchFilters.tsx` `<= 300` lines.
* `client-app/src/features/search/components/SearchSidebar.tsx`, `client-app/src/features/search/components/SearchHeader.tsx`, `client-app/src/features/search/components/SearchFilters.tsx`, `client-app/src/features/search/components/SearchResultRow.tsx`, `client-app/src/features/search/components/SearchResults.tsx`, `client-app/src/app/search/page.tsx` (Modify): Wire desktop (`SearchSidebar`) + mobile (`SearchFilters`) + query-bar (`SearchHeader`) `?verified=1` persistence, `SearchResults` `hasFilters`/`Pagination`, and gate `"موثق"` badge on `is_verified === true`.

### Stage 3 — `technician-app/` (Port `3002`, All Create)
* **Project Config:** `technician-app/package.json` (matching `admin-app/package.json` exact versions including `@radix-ui/*`, `browser-image-compression`, `lucide-react`, `@supabase/ssr`, `@supabase/supabase-js`, `next: 16.4.6`, `react: 19.3.0`, `tailwindcss: 4.3.3`), `technician-app/tsconfig.json`, `technician-app/next.config.ts` (`experimental.serverActions.bodySizeLimit: "6mb"`, Supabase `remotePatterns`), `technician-app/eslint.config.mjs`, `technician-app/.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CLIENT_APP_URL`, `CLIENT_APP_URL`, `REVALIDATION_SECRET`, `NEXT_PUBLIC_ADMIN_WHATSAPP`, `NEXT_PUBLIC_VODAFONE_CASH_NUMBER`, `NEXT_PUBLIC_INSTAPAY_HANDLE`), `technician-app/.gitignore`, `technician-app/README.md`.
* **App Shell & Proxy:** `technician-app/src/proxy.ts` (`proxy` protecting `/onboarding` and `/dashboard` with `sb-tech-auth`), `technician-app/src/app/layout.tsx`, `technician-app/src/app/globals.css`, `technician-app/src/app/page.tsx` (server redirect to `/dashboard`, `/onboarding`, or `/login`), `technician-app/src/app/error.tsx`, `technician-app/src/app/not-found.tsx`, `technician-app/src/app/loading.tsx`.
* **Infrastructure Lib:** `technician-app/src/lib/supabase/client.ts`, `technician-app/src/lib/supabase/server.ts`, `technician-app/src/lib/storage.ts` (`< 400KB` compression + `isHeicFile` rejection matching `admin-app`), `technician-app/src/lib/utils.ts` (`01[0125][0-9]{8}` / `201[0125][0-9]{8}` sanitizers & `formatEgyptianWhatsAppUrl`), `technician-app/src/lib/constants.ts` (exports `ADMIN_PHONE_NUMBER` and `ADMIN_WHATSAPP_NUMBER` reading `process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "201019979315"` + env-configured wallet fields), `technician-app/src/lib/cache-tags.ts`, `technician-app/src/lib/revalidate-client.ts`, `technician-app/src/lib/hooks/useUrlState.ts`.
* **Shared UI (`<= 300` lines/file):** `technician-app/src/components/ui/{Button.tsx,Card.tsx,Input.tsx,Textarea.tsx,Select.tsx,Badge.tsx,Dialog.tsx,Modal.tsx,Separator.tsx,Skeleton.tsx,Avatar.tsx,index.ts}` and `technician-app/src/components/layout/{Header.tsx,Footer.tsx,ThemeToggle.tsx,index.ts}`.
* **Auth Feature:** `technician-app/src/app/(auth)/{login/page.tsx,forgot-password/page.tsx,reset-password/page.tsx,auth/callback/route.ts,auth/confirm/route.ts,auth/signout/route.ts}` and `technician-app/src/features/auth/{types.ts,queries.ts,actions.ts,server-guard.ts,index.ts,components/TechAuthForm.tsx,components/ForgotPasswordForm.tsx,components/ResetPasswordForm.tsx,components/RoleConflictCard.tsx,components/index.ts}`.
* **Onboarding Feature:** `technician-app/src/app/onboarding/page.tsx` and `technician-app/src/features/onboarding/{types.ts,queries.ts,actions.ts,index.ts,components/OnboardingForm.tsx,components/IdCardPrivacyNotice.tsx,components/IdCardUploader.tsx,components/index.ts}`.
* **Dashboard Feature:** `technician-app/src/app/dashboard/page.tsx` and `technician-app/src/features/dashboard/{types.ts,queries.ts,actions.ts,index.ts,components/DashboardView.tsx,components/VisibilityStatusCard.tsx,components/EngagementStatsCard.tsx,components/ShareProfileButton.tsx,components/CalendarReminderButton.tsx,components/ReviewsReadOnlyList.tsx,components/ProfileEditForm.tsx,components/SubscriptionPlansSection.tsx,components/ReceiptUploadForm.tsx,components/RejectedIdReuploadForm.tsx,components/index.ts}`.

### Stage 4 — `admin-app/` (Port `3001`)
* `admin-app/src/lib/actions.ts` (Modify): Map `'Cannot delete self-registered technician'` and `'Admin note is required when overriding subscription plan days'` in `RPC_MESSAGE_MAP`.
* `admin-app/src/features/overview/types.ts`, `admin-app/src/features/overview/queries.ts`, `admin-app/src/features/overview/components/OverviewCards.tsx` (Modify): Add `totalViews30d`, `totalContactClicks30d`, and `expiringSoonCount` (linking to `/technicians?tab=expiring`) using `admin_get_overview_engagement()`, keeping `OverviewCards.tsx` `<= 300` lines (extracting `admin-app/src/features/overview/components/OverviewEngagementCard.tsx` if needed).
* `admin-app/src/features/subscriptions/{types.ts,queries.ts,actions.ts,components/SubscriptionsManager.tsx,components/ReceiptModal.tsx,components/SubscriptionsTable.tsx}` (Modify) & `admin-app/src/features/subscriptions/components/ReceiptPlanSummary.tsx` (Create): Display `plan_code`, `requested_days`, and `expected_amount_egp`; update `approveSubscriptionRequestAction(requestId, days?: number | null, adminNote?: string)` to forward `days ?? null` with `[30, 90, 180, 365]` override controls; extract `ReceiptPlanSummary.tsx` to keep `ReceiptModal.tsx` `<= 300` lines.
* `admin-app/src/features/technicians/{types.ts,queries.ts,actions.ts,management-actions.ts}` (Modify): Add `is_verified`, `last_expiry_reminder_at`, `has_pending_receipt`, `views_30d`, `contact_clicks_30d` to `TechnicianListItem`; fetch `admin_list_technician_stats()`; add `toggleTechnicianVerifiedAction` (passing `{ includeCategoriesTaxonomy: false }` to `buildTechnicianCacheTags`, keeping `admin-app/src/lib/cache-tags.ts` unchanged), `markExpiryRemindedAction`, and `deleteUnclaimedTechnicianAction` (`avatars` cleanup + `{ includeCategoriesTaxonomy: wasPubliclyVisible }`).
* `admin-app/src/features/technicians/components/{useTechnicianActions.ts,TechniciansManager.tsx,TechnicianStatsTabs.tsx,TechniciansTable.tsx,TechniciansCards.tsx,VerificationModal.tsx,ExtendSubscriptionModal.tsx,SubscriptionDaysPicker.tsx,index.ts}` (Modify) & `admin-app/src/features/technicians/components/{ExpiringWarningBanner.tsx,TechnicianEngagementModal.tsx,TechnicianRowActions.tsx,ConfirmDeleteUnclaimedModal.tsx}` (Create): Wire `?tab=expiring` (`<= 5` days, aligned `"أوشك"` badge), canonical `11`-digit `01xxxxxxxxx` cross-field duplicate-phone flagging, `[30, 90, 180, 365]` 4-button grid/labels, `formatEgyptianWhatsAppUrl` reminder links, and extract `TechnicianRowActions.tsx` so `TechniciansTable.tsx` stays `<= 300` lines.

### Verification Plan

* **Database & Security Advisors:** Apply migration `013` (and `014` post-Stage 4), verify `docs/SCHEMA.sql` parity across `001–014`, and run Supabase `get_advisors` (`security` and `performance`) confirming zero RLS-disabled public tables, `public_technicians` and `public_technician_reviews` as the sole intentional `SECURITY DEFINER` views, and zero mutable `search_path` warnings.
* **Build & Static Checks (All 3 Apps):** Run `npm run lint` and `npm run build` independently in `client-app`, `technician-app`, and `admin-app` with zero errors; verify every `.tsx` file is `<= 300` lines and uses semantic CSS tokens only (except the `AGENTS.md`-permitted `bg-black/60` and `bg-black/75` backdrops).
* **Happy-Path & Edge-Case Integration Checks (Ports `3000`, `3001`, `3002`):**
  1. **Auth, Onboarding & Dashboard (`technician-app`):** Verify `get_my_account_role()` blocks `admin` and `client` accounts with `RoleConflictCard` + local sign-out while allowing `role === 'technician' || role === null` to enter `/onboarding` and `/dashboard`; verify `is_email_verified()` and `is_verified = false AND last_expiry_reminder_at IS NULL` on insert; verify `< 400KB` compression, HEIC rejection, onboarding DB-failure storage rollback, rejected ID re-upload reset (`pending`, `rejection_reason = NULL`) followed by clean old-file deletion while active `pending`/`approved` `id_card_path` deletion is rejected by RLS, and post-approval lock on `full_name`, `category_id`, `id_card_path`, and `is_verified`; verify `VisibilityStatusCard` hides accounts when `subscription_ends_at` is `NULL` or `<= now()`, `"مشاركة صفحتي"` is disabled when hidden, and `EngagementStatsCard` hides counters when 30-day total `< 5` and displays all 3 metrics at `>= 5`.
  2. **Tracking, Filtering & Revalidation (`client-app`):** Verify public directory routes return zero `Set-Cookie` headers; verify `POST /api/track` rejects cross-origin requests (`403`), rejects invalid payloads (`400`), skips bots (`204`), blocks direct `anon` RPC calls lacking `TRACKING_SECRET`, skips `?src=tech_preview`, and deduplicates `sessionStorage` per Cairo day; verify `"موثق"` badge renders strictly when `is_verified === true`, `"موثق فقط"` (`?verified=1`) persists across `/categories/[slug]`, `SearchSidebar`, `SearchFilters`, `SearchHeader`, and `Pagination`, and `GA4` mounts only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set; verify `/api/revalidate` returns HTTP `200` on `is_verified` toggles and profile edits without invalidating `taxonomy:areas`.
  3. **Admin Approvals & Guarded Cleanup (`admin-app`):** Verify `subscription_requests` rejects spoofed `NULL`/inactive `plan_code`, `idx_one_pending_per_technician` blocks duplicate pending requests, `ReceiptModal` displays `expected_amount_egp` (`500 / 1,350 / 2,400 / 4,200` EGP) and forwards `days = null` by default (resolving `requested_days` server-side) while requiring `admin_note` on `[30, 90, 180, 365]` overrides, cross-field duplicate phone/WhatsApp detection matches `010...` with `2010...`, `last_expiry_reminder_at` persists on reminder click, and `admin_delete_unclaimed_technician` deletes `user_id IS NULL` + `avatars` file + revalidates `client-app` while throwing `'Cannot delete self-registered technician'` for `user_id IS NOT NULL`.
