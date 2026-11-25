-- ============================================================
-- Migration: 008_audit_hardening.sql
-- سد ثغرات المراجعة الأمنية وتوحيد الدوال والسياسات:
--   1) منع العميل من حذف أو تعديل التقييمات المخفية إدارياً + التحقق من الدور الحصري
--   2) حماية email و auth_provider من التعديل المباشر في client_profiles
--   3) تصفير app.allow_rating_sync بعد التحديث في recalculate_technician_rating
--   4) إضافة RPC ذرية لتطهير حساب العميل وحذف تقييماته admin_soft_purge_client
--   5) إضافة RPC خفيفة للتحقق من ملكية الفني is_own_technician
--   6) تشديد سياسات التخزين لمخزني avatars و receipts للصنايعية أو الأدمن فقط
-- ============================================================

-- 1) إغلاق ثغرة حذف/تعديل التقييم المخفي إدارياً والتحقق من الدور الحصري للعميل
DROP POLICY IF EXISTS "Client updates own published review or Admin updates all" ON public.technician_reviews;
CREATE POLICY "Client updates own published review or Admin updates all"
  ON public.technician_reviews FOR UPDATE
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
    OR public.is_admin()
  )
  WITH CHECK (
    (
      user_id = (select auth.uid())
      AND status = 'published'
      AND (select public.has_client_exclusive_role())
    )
    OR public.is_admin()
  );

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
    OR public.is_admin()
  );

-- 2) حماية email و auth_provider في protect_client_profile_fields()
CREATE OR REPLACE FUNCTION public.protect_client_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.auth_provider IS DISTINCT FROM OLD.auth_provider
     OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
     OR NEW.banned_reason IS DISTINCT FROM OLD.banned_reason
     OR NEW.banned_at IS DISTINCT FROM OLD.banned_at
     OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    RAISE EXCEPTION 'Not authorized to modify moderation, identity, or ownership fields';
  END IF;

  RETURN NEW;
END;
$$;

-- 3) تصفير app.allow_rating_sync بعد التحديث في recalculate_technician_rating(uuid)
CREATE OR REPLACE FUNCTION public.recalculate_technician_rating(p_technician_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  UPDATE public.technicians
  SET avg_rating = v_avg,
      reviews_count = v_count
  WHERE id = p_technician_id;

  PERFORM set_config('app.allow_rating_sync', 'off', true);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_technician_rating(uuid) FROM PUBLIC;

-- 4) دالة RPC ذرية لتطهير العميل وحذف تقييماته إدارياً
CREATE OR REPLACE FUNCTION public.admin_soft_purge_client(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Client profile not found';
  END IF;

  DELETE FROM public.technician_reviews
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_soft_purge_client(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_soft_purge_client(uuid) TO authenticated;

-- 5) دالة RPC خفيفة للتحقق من ملكية حساب الصنايعي
CREATE OR REPLACE FUNCTION public.is_own_technician(p_technician_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_technician_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = p_technician_id AND t.user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_own_technician(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_own_technician(uuid) TO authenticated;

-- 6) تشديد سياسات Storage لمخزني avatars و receipts (الصنايعي الحصري أو الأدمن فقط)
DROP POLICY IF EXISTS "User uploads own avatar" ON storage.objects;
CREATE POLICY "User uploads own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

DROP POLICY IF EXISTS "User updates own avatar" ON storage.objects;
CREATE POLICY "User updates own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

DROP POLICY IF EXISTS "User deletes own avatar" ON storage.objects;
CREATE POLICY "User deletes own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

DROP POLICY IF EXISTS "User uploads own receipt" ON storage.objects;
CREATE POLICY "User uploads own receipt"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );
