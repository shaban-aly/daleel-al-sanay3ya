-- ============================================================
-- Migration: 009_add_security_revokes.sql
-- Project: دليل الصنايعية (MVP)
-- Added REVOKE statements for older SECURITY DEFINER functions that lacked explicit permission controls.
-- ============================================================

-- 1. Revoke public access from all SECURITY DEFINER functions.
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_technician_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.extend_technician_subscription(uuid, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_subscription_request(uuid, int, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reject_subscription_request(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_technician(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_create_technician(uuid, text, text, text, uuid, uuid) FROM PUBLIC;

-- 2. Grant EXECUTE to the authenticated role (application users).
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.protect_technician_fields() TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_technician_subscription(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_subscription_request(uuid, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_subscription_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_technician(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_technician(uuid, text, text, text, uuid, uuid) TO authenticated;

-- Note: Each function internally checks `public.is_admin()` where needed, ensuring only admins can perform privileged actions.
