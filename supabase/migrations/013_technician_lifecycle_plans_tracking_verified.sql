-- ============================================================
-- Migration: 013_technician_lifecycle_plans_tracking_verified.sql
-- Project: دليل الصنايعية (Stage 1)
-- Scope:
--   1) Decouple is_verified & add last_expiry_reminder_at on public.technicians
--   2) Append t.is_verified (18th column) to public.public_technicians
--   3) Update idx_technicians_category_rating_sort with is_verified DESC tie-breaker
--   4) Harden protect_technician_fields() & Technician INSERT RLS
--   5) Add public.subscription_plans (1m active; 3m/6m/1y inactive until Stage 4 / 014)
--      & snapshot columns + trigger + RLS on public.subscription_requests
--      & update approve_subscription_request(uuid, integer, text)
--   6) Create private.app_secrets, public.technician_daily_stats, track_technician_event(),
--      admin_get_overview_engagement(), and admin_list_technician_stats()
--   7) Update storage.buckets size limits & add scoped DELETE policies for id-cards & receipts
--   8) Add admin_set_technician_verified(), admin_mark_expiry_reminded(),
--      and admin_delete_unclaimed_technician()
-- ============================================================

-- ============================================================
-- 1) Extend public.technicians (is_verified & last_expiry_reminder_at)
-- ============================================================
ALTER TABLE public.technicians
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_expiry_reminder_at timestamptz NULL;

-- ============================================================
-- 2) Update public.public_technicians view (18th column: t.is_verified)
--    Preserves security_definer context intentionally so anon can read
--    only approved, active, unexpired listings without exposing id_card_path.
-- ============================================================
CREATE OR REPLACE VIEW public.public_technicians AS
SELECT
  t.id,
  t.full_name,
  t.category_id,
  c.name AS category_name,
  t.area_id,
  a.name AS area_name,
  t.phone,
  t.whatsapp,
  t.bio,
  t.avatar_url,
  t.created_at,
  c.technician_title AS category_technician_title,
  c.plural_title AS category_plural_title,
  c.short_name AS category_short_name,
  t.avg_rating,
  t.reviews_count,
  c.slug AS category_slug,
  t.is_verified
FROM public.technicians t
JOIN public.categories c ON c.id = t.category_id AND c.is_active = true
JOIN public.areas a ON a.id = t.area_id AND a.is_active = true
WHERE t.verification_status = 'approved'
  AND t.is_active = true
  AND t.subscription_ends_at IS NOT NULL
  AND t.subscription_ends_at > now();

GRANT SELECT ON public.public_technicians TO anon, authenticated;

-- ============================================================
-- 3) Recreate idx_technicians_category_rating_sort with is_verified tie-breaker
-- ============================================================
DROP INDEX IF EXISTS public.idx_technicians_category_rating_sort;
CREATE INDEX idx_technicians_category_rating_sort
  ON public.technicians (category_id, avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC)
  WHERE verification_status = 'approved' AND is_active = true;

-- ============================================================
-- 4) Harden protect_technician_fields() & Technician INSERT RLS
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_technician_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF (NEW.avg_rating IS DISTINCT FROM OLD.avg_rating
      OR NEW.reviews_count IS DISTINCT FROM OLD.reviews_count)
     AND current_setting('app.allow_rating_sync', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Not authorized to modify rating statistics';
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.last_expiry_reminder_at IS DISTINCT FROM OLD.last_expiry_reminder_at THEN
    RAISE EXCEPTION 'Not authorized to modify subscription or account status fields';
  END IF;

  IF OLD.verification_status = 'approved'
     AND (
       NEW.id_card_path IS DISTINCT FROM OLD.id_card_path
       OR NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.category_id IS DISTINCT FROM OLD.category_id
     ) THEN
    RAISE EXCEPTION 'Verified identity fields and ID card are locked after approval';
  END IF;

  IF OLD.verification_status = 'rejected'
     AND NEW.id_card_path IS DISTINCT FROM OLD.id_card_path THEN
    NEW.verification_status := 'pending';
    NEW.rejection_reason := NULL;
  ELSE
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Not authorized to modify verification status';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_technician_fields() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Technician creates own profile" ON public.technicians;
CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_technician_exclusive_role())
    AND verification_status = 'pending'
    AND rejection_reason IS NULL
    AND subscription_ends_at IS NULL
    AND is_active = true
    AND is_verified = false
    AND last_expiry_reminder_at IS NULL
    AND avg_rating = 0
    AND reviews_count = 0
  );

-- ============================================================
-- 5) Multi-tier subscription plans & plan-aware subscription_requests
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  code text PRIMARY KEY CHECK (code IN ('1m', '3m', '6m', '1y')),
  name_ar text NOT NULL,
  duration_days integer NOT NULL CHECK (duration_days > 0),
  price_egp integer NOT NULL CHECK (price_egp > 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.subscription_plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.subscription_plans TO authenticated;

DROP POLICY IF EXISTS "Authenticated users read subscription plans" ON public.subscription_plans;
CREATE POLICY "Authenticated users read subscription plans"
  ON public.subscription_plans FOR SELECT
  TO authenticated
  USING (true);

-- Seed 1m active; 3m/6m/1y stay inactive until Stage 4 (admin-app) deploys & 014 activates them
INSERT INTO public.subscription_plans (code, name_ar, duration_days, price_egp, is_active, sort_order)
VALUES
  ('1m', 'شهر واحد', 30, 500, true, 1),
  ('3m', '3 أشهر', 90, 1350, false, 2),
  ('6m', '6 أشهر', 180, 2400, false, 3),
  ('1y', 'سنة كاملة', 365, 4200, false, 4)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.subscription_requests
  ADD COLUMN IF NOT EXISTS plan_code text REFERENCES public.subscription_plans(code),
  ADD COLUMN IF NOT EXISTS requested_days integer,
  ADD COLUMN IF NOT EXISTS expected_amount_egp integer;

CREATE OR REPLACE FUNCTION public.snapshot_subscription_request_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan public.subscription_plans%ROWTYPE;
BEGIN
  IF NEW.plan_code IS NULL THEN
    RAISE EXCEPTION 'Subscription plan code is required';
  END IF;

  SELECT *
  INTO v_plan
  FROM public.subscription_plans
  WHERE code = NEW.plan_code
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or inactive subscription plan: %', NEW.plan_code;
  END IF;

  NEW.requested_days := v_plan.duration_days;
  NEW.expected_amount_egp := v_plan.price_egp;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.snapshot_subscription_request_plan() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_snapshot_subscription_request_plan ON public.subscription_requests;
CREATE TRIGGER trg_snapshot_subscription_request_plan
  BEFORE INSERT ON public.subscription_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.snapshot_subscription_request_plan();

DROP POLICY IF EXISTS "Technician submits own renewal request" ON public.subscription_requests;
CREATE POLICY "Technician submits own renewal request"
  ON public.subscription_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_technician_exclusive_role())
    AND (select public.is_email_verified())
    AND status = 'pending'
    AND admin_note IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = technician_id AND t.user_id = (select auth.uid())
    )
  );

DROP FUNCTION IF EXISTS public.approve_subscription_request(uuid, integer, text);
CREATE FUNCTION public.approve_subscription_request(
  p_request_id uuid,
  p_days integer DEFAULT NULL,
  p_admin_note text DEFAULT NULL
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req public.subscription_requests%ROWTYPE;
  v_effective_days integer;
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  SELECT * INTO v_req
  FROM public.subscription_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Request has already been reviewed';
  END IF;

  v_effective_days := COALESCE(p_days, v_req.requested_days, 30);

  IF p_days IS NOT NULL
     AND p_days IS DISTINCT FROM v_req.requested_days
     AND NULLIF(trim(COALESCE(p_admin_note, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Admin note is required when overriding subscription plan days';
  END IF;

  UPDATE public.subscription_requests
  SET status = 'approved',
      admin_note = p_admin_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = p_request_id;

  v_new_end := public.extend_technician_subscription(v_req.technician_id, v_effective_days);
  RETURN v_new_end;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_subscription_request(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_subscription_request(uuid, integer, text) TO authenticated;

-- ============================================================
-- 6) Private secrets & daily engagement tracking
-- ============================================================
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.app_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.app_secrets FROM PUBLIC, anon, authenticated;
-- Provision 'TRACKING_SECRET' out-of-band via SQL Editor / Vault to match client-app's TRACKING_SECRET env var:
-- INSERT INTO private.app_secrets (key, value) VALUES ('TRACKING_SECRET', '<secret>')
-- ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

CREATE TABLE IF NOT EXISTS public.technician_daily_stats (
  technician_id uuid NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  stat_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Africa/Cairo')::date,
  views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  call_clicks integer NOT NULL DEFAULT 0 CHECK (call_clicks >= 0),
  whatsapp_clicks integer NOT NULL DEFAULT 0 CHECK (whatsapp_clicks >= 0),
  PRIMARY KEY (technician_id, stat_date)
);

CREATE INDEX IF NOT EXISTS idx_technician_daily_stats_date
  ON public.technician_daily_stats (stat_date DESC, technician_id);

ALTER TABLE public.technician_daily_stats ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.technician_daily_stats FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.technician_daily_stats TO authenticated;

DROP POLICY IF EXISTS "Technician reads own stats or Admin reads all" ON public.technician_daily_stats;
CREATE POLICY "Technician reads own stats or Admin reads all"
  ON public.technician_daily_stats FOR SELECT
  TO authenticated
  USING (public.is_own_technician(technician_id) OR (select public.is_admin()));

CREATE OR REPLACE FUNCTION public.track_technician_event(
  p_technician_id uuid,
  p_event_type text,
  p_tracking_secret text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_expected_secret text;
  v_today date;
BEGIN
  SELECT value
  INTO v_expected_secret
  FROM private.app_secrets
  WHERE key = 'TRACKING_SECRET';

  IF NULLIF(v_expected_secret, '') IS NULL
     OR p_tracking_secret IS NULL
     OR p_tracking_secret <> v_expected_secret THEN
    RAISE EXCEPTION 'Unauthorized tracking request';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  IF p_event_type NOT IN ('profile_view', 'phone_click', 'whatsapp_click') THEN
    RAISE EXCEPTION 'Invalid event type';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.public_technicians pt
    WHERE pt.id = p_technician_id
  ) THEN
    RETURN;
  END IF;

  v_today := (now() AT TIME ZONE 'Africa/Cairo')::date;

  INSERT INTO public.technician_daily_stats (
    technician_id,
    stat_date,
    views_count,
    call_clicks,
    whatsapp_clicks
  )
  VALUES (
    p_technician_id,
    v_today,
    CASE WHEN p_event_type = 'profile_view' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'phone_click' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'whatsapp_click' THEN 1 ELSE 0 END
  )
  ON CONFLICT (technician_id, stat_date)
  DO UPDATE SET
    views_count = public.technician_daily_stats.views_count + EXCLUDED.views_count,
    call_clicks = public.technician_daily_stats.call_clicks + EXCLUDED.call_clicks,
    whatsapp_clicks = public.technician_daily_stats.whatsapp_clicks + EXCLUDED.whatsapp_clicks;
END;
$$;

REVOKE ALL ON FUNCTION public.track_technician_event(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_technician_event(uuid, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_overview_engagement()
RETURNS TABLE (
  total_views_30d bigint,
  total_contact_clicks_30d bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since date;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_since := ((now() AT TIME ZONE 'Africa/Cairo')::date - 29);

  RETURN QUERY
  SELECT
    COALESCE(SUM(s.views_count), 0)::bigint AS total_views_30d,
    COALESCE(SUM(s.call_clicks + s.whatsapp_clicks), 0)::bigint AS total_contact_clicks_30d
  FROM public.technician_daily_stats s
  WHERE s.stat_date >= v_since;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_overview_engagement() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_overview_engagement() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_technician_stats()
RETURNS TABLE (
  technician_id uuid,
  views_30d bigint,
  contact_clicks_30d bigint,
  total_views bigint,
  total_contact_clicks bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since date;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_since := ((now() AT TIME ZONE 'Africa/Cairo')::date - 29);

  RETURN QUERY
  SELECT
    s.technician_id,
    COALESCE(SUM(CASE WHEN s.stat_date >= v_since THEN s.views_count ELSE 0 END), 0)::bigint AS views_30d,
    COALESCE(SUM(CASE WHEN s.stat_date >= v_since THEN (s.call_clicks + s.whatsapp_clicks) ELSE 0 END), 0)::bigint AS contact_clicks_30d,
    COALESCE(SUM(s.views_count), 0)::bigint AS total_views,
    COALESCE(SUM(s.call_clicks + s.whatsapp_clicks), 0)::bigint AS total_contact_clicks
  FROM public.technician_daily_stats s
  GROUP BY s.technician_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_technician_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_technician_stats() TO authenticated;

-- ============================================================
-- 7) Storage bucket limits & scoped DELETE policies
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',  'avatars',  true,  512000, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('id-cards', 'id-cards', false, 512000, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 768000, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Owner or Admin deletes unreferenced id-card" ON storage.objects;
CREATE POLICY "Owner or Admin deletes unreferenced id-card"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (
      (select public.is_admin())
      OR (
        (storage.foldername(name))[1] = (select auth.uid())::text
        AND (select public.has_technician_exclusive_role())
        AND NOT EXISTS (
          SELECT 1 FROM public.technicians t
          WHERE t.user_id = (select auth.uid())
            AND t.id_card_path = name
        )
      )
    )
  );

DROP POLICY IF EXISTS "Owner or Admin deletes unreferenced receipt" ON storage.objects;
CREATE POLICY "Owner or Admin deletes unreferenced receipt"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (
      (select public.is_admin())
      OR (
        (storage.foldername(name))[1] = (select auth.uid())::text
        AND (select public.has_technician_exclusive_role())
        AND NOT EXISTS (
          SELECT 1 FROM public.subscription_requests sr
          WHERE sr.receipt_path = name
        )
      )
    )
  );

-- ============================================================
-- 8) Admin guarded RPCs: is_verified, expiry reminder, unclaimed delete
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_set_technician_verified(
  p_technician_id uuid,
  p_is_verified boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL OR p_is_verified IS NULL THEN
    RAISE EXCEPTION 'Technician ID and verification flag are required';
  END IF;

  UPDATE public.technicians
  SET is_verified = p_is_verified
  WHERE id = p_technician_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_technician_verified(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_technician_verified(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_mark_expiry_reminded(
  p_technician_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  UPDATE public.technicians
  SET last_expiry_reminder_at = now()
  WHERE id = p_technician_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_expiry_reminded(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mark_expiry_reminded(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_unclaimed_technician(
  p_technician_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tech public.technicians%ROWTYPE;
  v_cat_slug text;
  v_cat_active boolean;
  v_area_active boolean;
  v_was_publicly_visible boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  SELECT *
  INTO v_tech
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  IF v_tech.user_id IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot delete self-registered technician';
  END IF;

  SELECT c.slug, c.is_active INTO v_cat_slug, v_cat_active
  FROM public.categories c
  WHERE c.id = v_tech.category_id;

  SELECT a.is_active INTO v_area_active
  FROM public.areas a
  WHERE a.id = v_tech.area_id;

  v_was_publicly_visible := (
    v_tech.verification_status = 'approved'
    AND v_tech.is_active = true
    AND v_tech.subscription_ends_at IS NOT NULL
    AND v_tech.subscription_ends_at > now()
    AND COALESCE(v_cat_active, false) = true
    AND COALESCE(v_area_active, false) = true
  );

  DELETE FROM public.technicians
  WHERE id = p_technician_id;

  RETURN jsonb_build_object(
    'avatar_url', v_tech.avatar_url,
    'category_slug', v_cat_slug,
    'was_publicly_visible', v_was_publicly_visible
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_unclaimed_technician(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_unclaimed_technician(uuid) TO authenticated;
