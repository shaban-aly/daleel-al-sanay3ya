-- ============================================================
-- Migration: 009_add_security_revokes.sql (guarded version)
-- Project: دليل الصنايعية (MVP)
-- Adds REVOKE and GRANT statements for older SECURITY DEFINER functions with existence checks.
-- ============================================================

-- 1. Revoke public access from all SECURITY DEFINER functions if they exist.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_admin' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'protect_technician_fields' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.protect_technician_fields() FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'extend_technician_subscription' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.extend_technician_subscription(uuid, int) FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'approve_subscription_request' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.approve_subscription_request(uuid, int, text) FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'reject_subscription_request' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.reject_subscription_request(uuid, text) FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'approve_technician' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.approve_technician(uuid) FROM PUBLIC;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'admin_create_technician' AND nspname = 'public') THEN
    REVOKE ALL ON FUNCTION public.admin_create_technician(uuid, text, text, text, uuid, uuid) FROM PUBLIC;
  END IF;
END $$;

-- 2. Grant EXECUTE to the authenticated role for the functions if they exist.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_admin' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'protect_technician_fields' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.protect_technician_fields() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'extend_technician_subscription' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.extend_technician_subscription(uuid, int) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'approve_subscription_request' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.approve_subscription_request(uuid, int, text) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'reject_subscription_request' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.reject_subscription_request(uuid, text) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'approve_technician' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.approve_technician(uuid) TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'admin_create_technician' AND nspname = 'public') THEN
    GRANT EXECUTE ON FUNCTION public.admin_create_technician(uuid, text, text, text, uuid, uuid) TO authenticated;
  END IF;
END $$;

-- Note: Each function internally checks `public.is_admin()` where needed, ensuring only admins can perform privileged actions.
