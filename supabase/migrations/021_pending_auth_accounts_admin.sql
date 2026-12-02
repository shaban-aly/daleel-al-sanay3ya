-- ============================================================
-- 021: Pending Auth Accounts Visibility, Portal Intent & Manual Admin Email Confirmation
-- ============================================================

-- 1. Server-side portal intent stamping (called from /auth/callback & /auth/confirm)
CREATE OR REPLACE FUNCTION public.stamp_portal_intent(p_portal text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current_intent text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  IF p_portal NOT IN ('technician', 'client') THEN
    RETURN false;
  END IF;

  -- Only stamp if user has not yet committed to any role table
  IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_uid)
     OR EXISTS (SELECT 1 FROM public.technicians WHERE user_id = v_uid)
     OR EXISTS (SELECT 1 FROM public.client_profiles WHERE user_id = v_uid) THEN
    RETURN false;
  END IF;

  SELECT NULLIF(trim(coalesce(u.raw_app_meta_data ->> 'portal_intent', '')), '')
  INTO v_current_intent
  FROM auth.users u
  WHERE u.id = v_uid;

  IF v_current_intent IS NOT NULL THEN
    RETURN false;
  END IF;

  UPDATE auth.users
  SET
    raw_app_meta_data = jsonb_set(
      coalesce(raw_app_meta_data, '{}'::jsonb),
      '{portal_intent}',
      to_jsonb(p_portal),
      true
    ),
    updated_at = now()
  WHERE id = v_uid;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.stamp_portal_intent(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.stamp_portal_intent(text) TO authenticated;

-- 2. Admin read-only listing of orphan/pending auth.users accounts
CREATE OR REPLACE FUNCTION public.admin_list_pending_auth_accounts(
  p_type text DEFAULT 'all',
  p_status text DEFAULT 'all',
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 25,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  auth_provider text,
  portal_intent text,
  email_confirmed boolean,
  email_confirmed_at timestamptz,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  total_count bigint,
  unconfirmed_count bigint,
  confirmed_incomplete_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_limit int := LEAST(GREATEST(coalesce(p_limit, 25), 1), 100);
  v_offset int := GREATEST(coalesce(p_offset, 0), 0);
  v_type text := CASE
    WHEN p_type IN ('technician', 'client', 'unknown') THEN p_type
    ELSE 'all'
  END;
  v_status text := CASE
    WHEN p_status IN ('unconfirmed', 'confirmed_incomplete') THEN p_status
    ELSE 'all'
  END;
  v_escaped_search text := NULLIF(
    trim(regexp_replace(coalesce(p_search, ''), '([\\_%])', '\\\1', 'g')),
    ''
  );
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH base_orphans AS (
    SELECT
      u.id AS user_id,
      coalesce(u.email, '')::text AS email,
      NULLIF(
        trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')),
        ''
      )::text AS full_name,
      CASE
        WHEN u.raw_app_meta_data ->> 'provider' = 'google' THEN 'google'
        ELSE 'email'
      END::text AS auth_provider,
      CASE
        WHEN u.raw_app_meta_data ->> 'portal_intent' IN ('technician', 'client')
          THEN u.raw_app_meta_data ->> 'portal_intent'
        WHEN u.raw_user_meta_data ->> 'account_type' IN ('technician', 'client')
          THEN u.raw_user_meta_data ->> 'account_type'
        ELSE 'unknown'
      END::text AS portal_intent,
      (u.email_confirmed_at IS NOT NULL) AS email_confirmed,
      u.email_confirmed_at,
      u.created_at,
      u.last_sign_in_at
    FROM auth.users u
    WHERE u.deleted_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = u.id)
  ),
  stats AS (
    SELECT
      count(*) FILTER (WHERE NOT b.email_confirmed)::bigint AS unconfirmed_count,
      count(*) FILTER (WHERE b.email_confirmed)::bigint AS confirmed_incomplete_count
    FROM base_orphans b
  ),
  filtered AS (
    SELECT b.*
    FROM base_orphans b
    WHERE (v_type = 'all' OR b.portal_intent = v_type)
      AND (
        v_status = 'all'
        OR (v_status = 'unconfirmed' AND NOT b.email_confirmed)
        OR (v_status = 'confirmed_incomplete' AND b.email_confirmed)
      )
      AND (
        v_escaped_search IS NULL
        OR b.email ILIKE '%' || v_escaped_search || '%' ESCAPE '\'
        OR coalesce(b.full_name, '') ILIKE '%' || v_escaped_search || '%' ESCAPE '\'
      )
  ),
  counted AS (
    SELECT
      f.*,
      count(*) OVER ()::bigint AS total_count
    FROM filtered f
  )
  SELECT
    c.user_id,
    c.email,
    c.full_name,
    c.auth_provider,
    c.portal_intent,
    c.email_confirmed,
    c.email_confirmed_at,
    c.created_at,
    c.last_sign_in_at,
    c.total_count,
    s.unconfirmed_count,
    s.confirmed_incomplete_count
  FROM counted c
  CROSS JOIN stats s
  ORDER BY c.created_at DESC, c.user_id DESC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_pending_auth_accounts(text, text, text, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_pending_auth_accounts(text, text, text, int, int) TO authenticated;

-- 3. Admin manual email confirmation for stuck unconfirmed accounts
CREATE OR REPLACE FUNCTION public.admin_confirm_pending_auth_email(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_confirmed_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin access required' USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_user_id');
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'admin_account_protected');
  END IF;

  UPDATE auth.users
  SET
    email_confirmed_at = now(),
    updated_at = now()
  WHERE id = p_user_id
    AND deleted_at IS NULL
    AND email_confirmed_at IS NULL
  RETURNING email_confirmed_at INTO v_confirmed_at;

  IF v_confirmed_at IS NULL THEN
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id AND deleted_at IS NULL) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'user_not_found');
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'already_confirmed');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'user_id', p_user_id,
    'email_confirmed_at', v_confirmed_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_confirm_pending_auth_email(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_pending_auth_email(uuid) TO authenticated;
