-- ============================================================
-- Migration: 007_role_isolation.sql
-- الفصل الصارم الثلاثي للأدوار (1 Account = 1 Role):
--   admin_users  !=  technicians  !=  client_profiles
-- وتنظيف أي سجلات متداخلة حالياً في client_profiles
-- ============================================================

-- 1) دالة موحدة لإرجاع دور الحساب الحالي داخل Supabase Auth
CREATE OR REPLACE FUNCTION public.get_my_account_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    WHEN EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid()) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid()) THEN 'technician'
    WHEN EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid()) THEN 'client'
    ELSE NULL
  END;
$$;

REVOKE ALL ON FUNCTION public.get_my_account_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_account_role() TO authenticated;

-- 2) دوال التحقق الحصري من الدور لسياسات RLS
CREATE OR REPLACE FUNCTION public.has_client_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_client_exclusive_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_client_exclusive_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_technician_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_technician_exclusive_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_technician_exclusive_role() TO authenticated;

-- 3) تحديث سياسات INSERT لفرض عدم تداخل الأدوار
DROP POLICY IF EXISTS "Client creates own profile" ON public.client_profiles;
CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_client_exclusive_role())
    AND is_banned = false
    AND banned_reason IS NULL
    AND banned_at IS NULL
    AND is_deleted = false
    AND deleted_at IS NULL
  );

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
        AND cp.profile_completed = true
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

DROP POLICY IF EXISTS "Technician creates own profile" ON public.technicians;
CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_technician_exclusive_role())
    AND verification_status = 'pending'
    AND subscription_ends_at IS NULL
    AND is_active = true
  );

-- 4) تنظيف أي سجلات متداخلة حالياً (حسابات أدمن أو صنايعية تسربت إلى client_profiles)
DELETE FROM public.client_profiles cp
WHERE EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = cp.user_id)
   OR EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = cp.user_id);
