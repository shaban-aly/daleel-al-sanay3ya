-- ============================================================
-- Migration: 012_client_data_layer_hardening.sql
-- Project: دليل الصنايعية (MVP)
-- Client data-layer hardening:
--   1) Append category_slug to public.public_technicians
--   2) Reconcile 005 vs SCHEMA.sql (technician_reviews DELETE RLS & exception-safe GUC reset)
--   3) Add SQL aggregation RPCs for category counts, available areas, and rating breakdown
--   4) Add pg_trgm search indexes & category rating sort partial composite index
--   5) Add DB-level anti-spam rate limit for public.contact_messages
-- ============================================================

-- ============================================================
-- 1) Append category_slug as the 17th column on public.public_technicians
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
  c.slug AS category_slug
FROM public.technicians t
JOIN public.categories c ON c.id = t.category_id AND c.is_active = true
JOIN public.areas a ON a.id = t.area_id AND a.is_active = true
WHERE t.verification_status = 'approved'
  AND t.is_active = true
  AND t.subscription_ends_at IS NOT NULL
  AND t.subscription_ends_at > now();

GRANT SELECT ON public.public_technicians TO anon, authenticated;

-- ============================================================
-- 2) Reconcile technician_reviews DELETE RLS & exception-safe GUC reset
-- ============================================================
DROP POLICY IF EXISTS "Client deletes own review or Admin deletes all" ON public.technician_reviews;
CREATE POLICY "Client deletes own review or Admin deletes all"
  ON public.technician_reviews FOR DELETE
  TO authenticated
  USING (
    (
      user_id = (select auth.uid())
      AND status = 'published'
      AND (select public.has_client_exclusive_role())
      AND EXISTS (
        SELECT 1 FROM public.client_profiles cp
        WHERE cp.user_id = (select auth.uid())
          AND cp.is_banned = false
          AND cp.is_deleted = false
      )
    )
    OR (select public.is_admin())
  );

CREATE OR REPLACE FUNCTION public.recalculate_technician_rating(p_technician_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_avg numeric(3,2);
  v_count int;
BEGIN
  IF p_technician_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::numeric(3,2),
    COUNT(*)::int
  INTO v_avg, v_count
  FROM public.technician_reviews r
  JOIN public.client_profiles cp ON cp.user_id = r.user_id
  WHERE r.technician_id = p_technician_id
    AND r.status = 'published'
    AND cp.is_banned = false
    AND cp.is_deleted = false;

  PERFORM set_config('app.allow_rating_sync', 'on', true);

  BEGIN
    UPDATE public.technicians
    SET avg_rating = v_avg,
        reviews_count = v_count
    WHERE id = p_technician_id;
  EXCEPTION
    WHEN OTHERS THEN
      PERFORM set_config('app.allow_rating_sync', 'off', true);
      RAISE;
  END;

  PERFORM set_config('app.allow_rating_sync', 'off', true);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_technician_rating(uuid) FROM PUBLIC, anon, authenticated;

-- ============================================================
-- 3) SQL aggregation RPCs for client-app public reads
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_public_category_counts()
RETURNS TABLE (category_id uuid, technician_count integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT
    pt.category_id,
    COUNT(*)::integer AS technician_count
  FROM public.public_technicians pt
  GROUP BY pt.category_id;
$$;

REVOKE ALL ON FUNCTION public.get_public_category_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_category_counts() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_category_available_areas(p_category_id uuid)
RETURNS TABLE (id uuid, name text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT DISTINCT
    pt.area_id AS id,
    pt.area_name AS name
  FROM public.public_technicians pt
  WHERE pt.category_id = p_category_id
  ORDER BY pt.area_name ASC, pt.area_id ASC;
$$;

REVOKE ALL ON FUNCTION public.get_category_available_areas(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_category_available_areas(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_technician_rating_breakdown(p_technician_id uuid)
RETURNS TABLE (rating smallint, review_count integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT
    ptr.rating,
    COUNT(*)::integer AS review_count
  FROM public.public_technician_reviews ptr
  WHERE ptr.technician_id = p_technician_id
  GROUP BY ptr.rating
  ORDER BY ptr.rating DESC;
$$;

REVOKE ALL ON FUNCTION public.get_technician_rating_breakdown(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_technician_rating_breakdown(uuid) TO anon, authenticated;

-- ============================================================
-- 4) Search & Category Rating Sort Indexes
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_technicians_full_name_trgm
  ON public.technicians USING gin (full_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_technicians_bio_trgm
  ON public.technicians USING gin (bio gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_technicians_category_rating_sort
  ON public.technicians (category_id, avg_rating DESC, reviews_count DESC, created_at DESC, id DESC)
  WHERE verification_status = 'approved' AND is_active = true;

-- ============================================================
-- 5) DB-level anti-spam rate limit for public.contact_messages
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_contact_messages_phone_created
  ON public.contact_messages (phone, created_at DESC);

CREATE OR REPLACE FUNCTION public.enforce_contact_message_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_recent_count integer;
BEGIN
  IF NEW.phone IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('contact_rate:' || NEW.phone));
  END IF;

  SELECT COUNT(*)::integer
  INTO v_recent_count
  FROM public.contact_messages
  WHERE phone = NEW.phone
    AND created_at >= now() - interval '10 minutes';

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'Rate limit exceeded for contact messages'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_contact_message_rate_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_contact_messages_rate_limit ON public.contact_messages;
CREATE TRIGGER trg_contact_messages_rate_limit
  BEFORE INSERT ON public.contact_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_contact_message_rate_limit();
