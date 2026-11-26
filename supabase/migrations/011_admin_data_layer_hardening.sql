-- ============================================================
-- Migration: 011_admin_data_layer_hardening.sql
-- Project: دليل الصنايعية (MVP)
-- Admin data-layer hardening:
--   1) Fix TOCTOU race condition in extend_technician_subscription
--   2) Add paginated cross-table RPC admin_list_reviews (with SQL offset clamping)
--   3) Add deterministic pagination indexes for reviews and client profiles
--   4) Add batch review count RPC admin_count_user_reviews
--   5) Harden admin_soft_purge_client against double-purge & search_path
-- ============================================================

-- ============================================================
-- 1) Fix TOCTOU race condition in extend_technician_subscription
-- ============================================================
CREATE OR REPLACE FUNCTION public.extend_technician_subscription(
  p_technician_id uuid,
  p_days integer DEFAULT 30
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  IF p_days IS NULL OR p_days <= 0 OR p_days > 365 THEN
    RAISE EXCEPTION 'Invalid duration days';
  END IF;

  PERFORM 1
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.subscription_requests
    WHERE technician_id = p_technician_id
      AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Pending subscription request exists';
  END IF;

  UPDATE public.technicians
  SET subscription_ends_at = GREATEST(COALESCE(subscription_ends_at, now()), now())
                             + make_interval(days => p_days)
  WHERE id = p_technician_id
  RETURNING subscription_ends_at INTO v_new_end;

  RETURN v_new_end;
END;
$$;

REVOKE ALL ON FUNCTION public.extend_technician_subscription(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.extend_technician_subscription(uuid, integer) TO authenticated;

-- ============================================================
-- 2) Paginated cross-table admin review listing RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_list_reviews(
  p_status text DEFAULT NULL,
  p_rating integer DEFAULT NULL,
  p_q text DEFAULT NULL,
  p_limit integer DEFAULT 15,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  technician_id uuid,
  technician_name text,
  category_slug text,
  user_id uuid,
  reviewer_name text,
  reviewer_email text,
  reviewer_is_banned boolean,
  reviewer_is_deleted boolean,
  rating smallint,
  comment text,
  status text,
  hidden_reason text,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit integer;
  v_offset integer;
  v_effective_offset bigint;
  v_total bigint;
  v_status text;
  v_rating integer;
  v_q text;
  v_pattern text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_limit := LEAST(GREATEST(COALESCE(p_limit, 15), 1), 100);
  v_offset := GREATEST(COALESCE(p_offset, 0), 0);

  v_status := CASE
    WHEN lower(trim(COALESCE(p_status, ''))) IN ('published', 'hidden')
      THEN lower(trim(p_status))
    ELSE NULL
  END;

  v_rating := CASE
    WHEN p_rating BETWEEN 1 AND 5 THEN p_rating
    ELSE NULL
  END;

  v_q := NULLIF(trim(COALESCE(p_q, '')), '');
  IF v_q IS NOT NULL THEN
    v_pattern := '%' || regexp_replace(v_q, '([%_\\])', '\\\1', 'g') || '%';
  ELSE
    v_pattern := NULL;
  END IF;

  IF v_pattern IS NOT NULL THEN
    SELECT COUNT(*)::bigint
    INTO v_total
    FROM public.technician_reviews r
    LEFT JOIN public.technicians t ON t.id = r.technician_id
    LEFT JOIN public.client_profiles cp ON cp.user_id = r.user_id
    WHERE (v_status IS NULL OR r.status = v_status)
      AND (v_rating IS NULL OR r.rating = v_rating)
      AND (
        COALESCE(r.comment, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(t.full_name, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(cp.full_name, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(cp.email, '') ILIKE v_pattern ESCAPE '\'
      );
  ELSE
    SELECT COUNT(*)::bigint
    INTO v_total
    FROM public.technician_reviews r
    WHERE (v_status IS NULL OR r.status = v_status)
      AND (v_rating IS NULL OR r.rating = v_rating);
  END IF;

  IF v_total = 0 THEN
    RETURN;
  END IF;

  IF v_offset >= v_total THEN
    v_effective_offset := ((v_total - 1) / v_limit) * v_limit;
  ELSE
    v_effective_offset := v_offset;
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.technician_id,
    t.full_name AS technician_name,
    c.slug AS category_slug,
    r.user_id,
    cp.full_name AS reviewer_name,
    cp.email AS reviewer_email,
    cp.is_banned AS reviewer_is_banned,
    cp.is_deleted AS reviewer_is_deleted,
    r.rating,
    r.comment,
    r.status,
    r.hidden_reason,
    r.admin_note,
    r.created_at,
    r.updated_at,
    v_total AS total_count
  FROM public.technician_reviews r
  LEFT JOIN public.technicians t ON t.id = r.technician_id
  LEFT JOIN public.categories c ON c.id = t.category_id
  LEFT JOIN public.client_profiles cp ON cp.user_id = r.user_id
  WHERE (v_status IS NULL OR r.status = v_status)
    AND (v_rating IS NULL OR r.rating = v_rating)
    AND (
      v_pattern IS NULL
      OR COALESCE(r.comment, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(t.full_name, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(cp.full_name, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(cp.email, '') ILIKE v_pattern ESCAPE '\'
    )
  ORDER BY r.created_at DESC, r.id DESC
  LIMIT v_limit OFFSET v_effective_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_reviews(text, integer, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_reviews(text, integer, text, integer, integer) TO authenticated;

-- ============================================================
-- 3) Deterministic pagination indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_technician_reviews_created_id
  ON public.technician_reviews (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_client_profiles_created_user_id
  ON public.client_profiles (created_at DESC, user_id DESC);

-- ============================================================
-- 4) Batch admin user review count RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_count_user_reviews(
  p_user_ids uuid[]
)
RETURNS TABLE (
  user_id uuid,
  reviews_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_user_ids IS NULL OR cardinality(p_user_ids) = 0 THEN
    RETURN;
  END IF;

  IF cardinality(p_user_ids) > 100 THEN
    RAISE EXCEPTION 'Too many user IDs requested (max 100)';
  END IF;

  RETURN QUERY
  SELECT r.user_id, COUNT(*)::bigint AS reviews_count
  FROM public.technician_reviews r
  WHERE r.user_id = ANY(p_user_ids)
  GROUP BY r.user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_count_user_reviews(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_count_user_reviews(uuid[]) TO authenticated;

-- ============================================================
-- 5) Harden admin_soft_purge_client against double purge & return atomic jsonb payload
-- ============================================================
DROP FUNCTION IF EXISTS public.admin_soft_purge_client(uuid);

CREATE FUNCTION public.admin_soft_purge_client(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_deleted_at timestamptz;
  v_banned_reason text;
  v_banned_at timestamptz;
  v_affected_reviews jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_user_id IS NULL
     OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id)
     OR EXISTS (SELECT 1 FROM public.technicians WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Invalid target account';
  END IF;

  UPDATE public.client_profiles
  SET is_deleted = true,
      deleted_at = now(),
      is_banned = true,
      banned_reason = COALESCE(NULLIF(banned_reason, ''), 'تم حذف الحساب وتطهير بياناته إدارياً'),
      banned_at = COALESCE(banned_at, now()),
      phone = NULL,
      full_name = 'مستخدم محذوف',
      profile_completed = false
  WHERE user_id = p_user_id
    AND is_deleted = false
  RETURNING deleted_at, banned_reason, banned_at
  INTO v_deleted_at, v_banned_reason, v_banned_at;

  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1
      FROM public.client_profiles
      WHERE user_id = p_user_id
        AND is_deleted = true
    ) THEN
      RAISE EXCEPTION 'Client profile already purged';
    ELSE
      RAISE EXCEPTION 'Client profile not found';
    END IF;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'technician_id', r.technician_id,
        'category_slug', c.slug
      )
    ),
    '[]'::jsonb
  )
  INTO v_affected_reviews
  FROM public.technician_reviews r
  LEFT JOIN public.technicians t ON t.id = r.technician_id
  LEFT JOIN public.categories c ON c.id = t.category_id
  WHERE r.user_id = p_user_id
    AND r.status = 'published';

  DELETE FROM public.technician_reviews
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'deleted_at', v_deleted_at,
    'banned_reason', v_banned_reason,
    'banned_at', v_banned_at,
    'affected_reviews', v_affected_reviews
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_soft_purge_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_soft_purge_client(uuid) TO authenticated;
