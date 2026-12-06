-- ============================================================
-- 022: Remove client_profiles.profile_completed column & dependencies
-- ============================================================

-- 1. Update technician_reviews INSERT policy without cp.profile_completed = true
DROP POLICY IF EXISTS "Completed non-banned client inserts own review" ON public.technician_reviews;

CREATE POLICY "Completed non-banned client inserts own review"
  ON public.technician_reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_client_exclusive_role())
    AND status = 'published'
    AND hidden_reason IS NULL
    AND admin_note IS NULL
    AND EXISTS (
      SELECT 1 FROM public.client_profiles cp
      WHERE cp.user_id = (select auth.uid())
        AND cp.is_banned = false
        AND cp.is_deleted = false
    )
    AND EXISTS (
      SELECT 1 FROM public.public_technicians pt
      WHERE pt.id = technician_id
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = technician_id AND t.user_id = (select auth.uid())
    )
  );

-- 2. Update admin_soft_purge_client without profile_completed
DROP FUNCTION IF EXISTS public.admin_soft_purge_client(uuid);
CREATE OR REPLACE FUNCTION public.admin_soft_purge_client(
  p_user_id uuid
)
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
      full_name = 'مستخدم محذوف'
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

-- 3. Drop the obsolete column
ALTER TABLE public.client_profiles
  DROP COLUMN IF EXISTS profile_completed;
