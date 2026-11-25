-- ============================================================
-- Migration: 010_security_hardening_fixes.sql
-- Project: دليل الصنايعية (MVP)
-- Security & DB audit hardening:
--   1) Fix 009 function signature mismatches & revoke trigger/internal functions
--   2) Append pg_temp to search_path on all public SECURITY DEFINER functions & handle_updated_at()
--   3) Prevent rating/rejection spoofing on technician INSERT
--   4) Enforce role isolation on id-cards storage policies & initPlan optimization on 008 storage policies
--   5) Bind client_profiles INSERT email to verified JWT email
--   6) Prevent subscription_requests moderation field spoofing on INSERT
--   7) Atomic cross-table 1 Account = 1 Role trigger guard (enforce_single_account_role)
-- ============================================================

-- ============================================================
-- 1) Fix 009 signature mismatches & harden function EXECUTE privileges
-- ============================================================

-- أ) تحديث سياسات القراءة العامة للمهن والمناطق لإزالة الاعتماد على is_admin() لغير الأدمن
-- حتى لا يتأثر anon عند حصر EXECUTE على is_admin() لـ authenticated فقط
DROP POLICY IF EXISTS "Anyone can view active categories" ON public.categories;
CREATE POLICY "Anyone can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Anyone can view active areas" ON public.areas;
CREATE POLICY "Anyone can view active areas"
  ON public.areas FOR SELECT
  USING (is_active = true);

-- ب) حصر الدوال القابلة للاستدعاء عبر RPC على authenticated فقط، ومنع PUBLIC و anon و authenticated
-- من استدعاء دوال التريجرات والدوال الداخلية
DO $$
DECLARE
  v_proc regprocedure;
  v_sig text;
  v_callable_rpcs text[] := ARRAY[
    'public.is_admin()',
    'public.extend_technician_subscription(uuid, integer)',
    'public.approve_subscription_request(uuid, integer, text)',
    'public.reject_subscription_request(uuid, text)',
    'public.approve_technician(uuid, integer)',
    'public.admin_create_technician(text, uuid, uuid, text, text, text, text, integer)'
  ];
  v_internal_funcs text[] := ARRAY[
    'public.protect_technician_fields()',
    'public.protect_client_profile_fields()',
    'public.protect_technician_review_fields()',
    'public.trg_sync_rating_from_review()',
    'public.trg_sync_rating_from_client_status()',
    'public.handle_updated_at()',
    'public.recalculate_technician_rating(uuid)'
  ];
BEGIN
  FOREACH v_sig IN ARRAY v_callable_rpcs LOOP
    v_proc := to_regprocedure(v_sig);
    IF v_proc IS NOT NULL THEN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', v_proc);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', v_proc);
    END IF;
  END LOOP;

  FOREACH v_sig IN ARRAY v_internal_funcs LOOP
    v_proc := to_regprocedure(v_sig);
    IF v_proc IS NOT NULL THEN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_proc);
    END IF;
  END LOOP;
END $$;

-- ============================================================
-- 2) Harden search_path (, pg_temp) on all functions (001–008)
-- ============================================================
DO $$
DECLARE
  v_proc regprocedure;
  v_sig text;
  v_public_funcs text[] := ARRAY[
    'public.is_admin()',
    'public.handle_updated_at()',
    'public.protect_technician_fields()',
    'public.extend_technician_subscription(uuid, integer)',
    'public.approve_subscription_request(uuid, integer, text)',
    'public.reject_subscription_request(uuid, text)',
    'public.approve_technician(uuid, integer)',
    'public.admin_create_technician(text, uuid, uuid, text, text, text, text, integer)',
    'public.protect_client_profile_fields()',
    'public.protect_technician_review_fields()',
    'public.recalculate_technician_rating(uuid)',
    'public.trg_sync_rating_from_review()',
    'public.trg_sync_rating_from_client_status()',
    'public.get_my_account_role()',
    'public.has_client_exclusive_role()',
    'public.has_technician_exclusive_role()',
    'public.admin_soft_purge_client(uuid)',
    'public.is_own_technician(uuid)'
  ];
BEGIN
  FOREACH v_sig IN ARRAY v_public_funcs LOOP
    v_proc := to_regprocedure(v_sig);
    IF v_proc IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', v_proc);
    END IF;
  END LOOP;

  v_proc := to_regprocedure('public.is_email_verified()');
  IF v_proc IS NOT NULL THEN
    EXECUTE format('ALTER FUNCTION %s SET search_path = auth, public, pg_temp', v_proc);
  END IF;
END $$;

-- ============================================================
-- 3) Prevent rating & rejection spoofing on technician INSERT
-- ============================================================
DROP POLICY IF EXISTS "Technician creates own profile" ON public.technicians;
CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_technician_exclusive_role())
    AND verification_status = 'pending'
    AND rejection_reason IS NULL
    AND subscription_ends_at IS NULL
    AND is_active = true
    AND avg_rating = 0
    AND reviews_count = 0
  );

-- ============================================================
-- 4) Role isolation on id-cards & initPlan optimization on storage policies
-- ============================================================
DROP POLICY IF EXISTS "Unapproved user uploads id-card" ON storage.objects;
CREATE POLICY "Unapproved user uploads id-card"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'id-cards'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
    AND NOT EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.user_id = (select auth.uid()) AND t.verification_status = 'approved'
    )
  );

DROP POLICY IF EXISTS "Unapproved user updates id-card" ON storage.objects;
CREATE POLICY "Unapproved user updates id-card"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
    AND NOT EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.user_id = (select auth.uid()) AND t.verification_status = 'approved'
    )
  );

DROP POLICY IF EXISTS "User uploads own avatar" ON storage.objects;
CREATE POLICY "User uploads own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

DROP POLICY IF EXISTS "User updates own avatar" ON storage.objects;
CREATE POLICY "User updates own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

DROP POLICY IF EXISTS "User deletes own avatar" ON storage.objects;
CREATE POLICY "User deletes own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

DROP POLICY IF EXISTS "User uploads own receipt" ON storage.objects;
CREATE POLICY "User uploads own receipt"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

-- ============================================================
-- 5) Bind client_profiles INSERT email to verified JWT email
-- ============================================================
DROP POLICY IF EXISTS "Client creates own profile" ON public.client_profiles;
CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_client_exclusive_role())
    AND lower(trim(email)) = lower(trim(coalesce((select auth.jwt() ->> 'email'), '')))
    AND is_banned = false
    AND banned_reason IS NULL
    AND banned_at IS NULL
    AND is_deleted = false
    AND deleted_at IS NULL
  );

-- ============================================================
-- 6) Prevent subscription_requests moderation field spoofing on INSERT
-- ============================================================
DROP POLICY IF EXISTS "Technician submits own renewal request" ON public.subscription_requests;
CREATE POLICY "Technician submits own renewal request"
  ON public.subscription_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND admin_note IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = technician_id AND t.user_id = (select auth.uid())
    )
  );

-- ============================================================
-- 7) Cross-table 1 Account = 1 Role atomic trigger guard
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_single_account_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(NEW.user_id::text));

  IF TG_TABLE_NAME = 'admin_users' THEN
    IF EXISTS (SELECT 1 FROM public.technicians WHERE user_id = NEW.user_id)
       OR EXISTS (SELECT 1 FROM public.client_profiles WHERE user_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Account % already belongs to a technician or client role', NEW.user_id;
    END IF;
  ELSIF TG_TABLE_NAME = 'technicians' THEN
    IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = NEW.user_id)
       OR EXISTS (SELECT 1 FROM public.client_profiles WHERE user_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Account % already belongs to an admin or client role', NEW.user_id;
    END IF;
  ELSIF TG_TABLE_NAME = 'client_profiles' THEN
    IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = NEW.user_id)
       OR EXISTS (SELECT 1 FROM public.technicians WHERE user_id = NEW.user_id) THEN
      RAISE EXCEPTION 'Account % already belongs to an admin or technician role', NEW.user_id;
    END IF;
  ELSE
    RAISE EXCEPTION 'Unsupported table % for enforce_single_account_role', TG_TABLE_NAME;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_single_account_role() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_admin_users_single_role ON public.admin_users;
CREATE TRIGGER trg_admin_users_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();

DROP TRIGGER IF EXISTS trg_technicians_single_role ON public.technicians;
CREATE TRIGGER trg_technicians_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();

DROP TRIGGER IF EXISTS trg_client_profiles_single_role ON public.client_profiles;
CREATE TRIGGER trg_client_profiles_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();
