-- ============================================================
-- Migration: 006_enforce_verified_client_email.sql
-- اشتراط توثيق البريد الإلكتروني (email_confirmed_at IS NOT NULL) في RLS
-- قبل إنشاء ملف العميل أو نشر أي تقييم للصنايعية
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_email_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = auth, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.is_email_verified() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_email_verified() TO authenticated;

DROP POLICY IF EXISTS "Client creates own profile" ON public.client_profiles;
CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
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
