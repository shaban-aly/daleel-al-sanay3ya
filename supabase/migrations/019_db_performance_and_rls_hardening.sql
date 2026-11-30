-- ============================================================
-- Migration 019: DB Performance and RLS Hardening
-- ============================================================

-- 1. Fix auth_rls_initplan (wrap auth.uid(), auth.jwt(), and public.is_admin() inside (select ...))

-- public.admin_users
DROP POLICY IF EXISTS "Admins can view admin list" ON public.admin_users;
CREATE POLICY "Admins can view admin list" ON public.admin_users FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- public.technicians
DROP POLICY IF EXISTS "Technician reads own profile or Admin reads all" ON public.technicians;
CREATE POLICY "Technician reads own profile or Admin reads all" ON public.technicians FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_admin()));

DROP POLICY IF EXISTS "Technician updates own profile or Admin updates all" ON public.technicians;
CREATE POLICY "Technician updates own profile or Admin updates all" ON public.technicians FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_admin())) WITH CHECK (user_id = (select auth.uid()) OR (select public.is_admin()));

-- public.subscription_requests
DROP POLICY IF EXISTS "Technician reads own requests or Admin reads all" ON public.subscription_requests;
CREATE POLICY "Technician reads own requests or Admin reads all" ON public.subscription_requests FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- public.client_profiles
DROP POLICY IF EXISTS "Client creates own profile" ON public.client_profiles;
CREATE POLICY "Client creates own profile" ON public.client_profiles FOR INSERT TO authenticated WITH CHECK (
  user_id = (select auth.uid())
  AND (select public.is_email_verified())
  AND (select public.has_client_exclusive_role())
  AND lower(trim(email)) = lower(trim(coalesce(((select auth.jwt()) ->> 'email'), '')))
  AND is_banned = false
  AND banned_reason IS NULL
  AND banned_at IS NULL
  AND is_deleted = false
  AND deleted_at IS NULL
);


-- 2. Add 5 missing FK covering indexes (unindexed_foreign_keys)
CREATE INDEX IF NOT EXISTS idx_technicians_area_id ON public.technicians (area_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_area_id ON public.service_requests (area_id);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_user_id ON public.subscription_requests (user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_plan_code ON public.subscription_requests (plan_code);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_reviewed_by ON public.subscription_requests (reviewed_by);


-- 3. Revoke EXECUTE from anon on authenticated-only helper RPCs
REVOKE ALL ON FUNCTION public.get_my_account_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_role() TO authenticated;

REVOKE ALL ON FUNCTION public.has_client_exclusive_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_client_exclusive_role() TO authenticated;

REVOKE ALL ON FUNCTION public.has_technician_exclusive_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_technician_exclusive_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_email_verified() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_email_verified() TO authenticated;

REVOKE ALL ON FUNCTION public.is_own_technician(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_own_technician(uuid) TO authenticated;
