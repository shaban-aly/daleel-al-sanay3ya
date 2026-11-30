-- ============================================================
-- Migration 020: Admin Technician Deletion, Manual Subscription Cancel,
--                Editable Subscription Plans & Extensible App Settings
-- ============================================================

-- 1) Replace admin_delete_unclaimed_technician with admin_delete_technician
--    (supports both admin-managed and self-registered technicians, collecting all storage paths)
CREATE OR REPLACE FUNCTION public.admin_delete_technician(
  p_technician_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tech public.technicians%ROWTYPE;
  v_cat_slug text;
  v_cat_active boolean;
  v_area_active boolean;
  v_was_publicly_visible boolean;
  v_receipt_paths jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  SELECT *
  INTO v_tech
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  SELECT c.slug, c.is_active INTO v_cat_slug, v_cat_active
  FROM public.categories c
  WHERE c.id = v_tech.category_id;

  SELECT a.is_active INTO v_area_active
  FROM public.areas a
  WHERE a.id = v_tech.area_id;

  v_was_publicly_visible := (
    v_tech.verification_status = 'approved'
    AND v_tech.is_active = true
    AND v_tech.subscription_ends_at IS NOT NULL
    AND v_tech.subscription_ends_at > now()
    AND COALESCE(v_cat_active, false) = true
    AND COALESCE(v_area_active, false) = true
  );

  SELECT COALESCE(jsonb_agg(sr.receipt_path), '[]'::jsonb)
  INTO v_receipt_paths
  FROM public.subscription_requests sr
  WHERE sr.technician_id = p_technician_id
    AND sr.receipt_path IS NOT NULL
    AND length(trim(sr.receipt_path)) > 0;

  DELETE FROM public.technicians
  WHERE id = p_technician_id;

  RETURN jsonb_build_object(
    'avatar_url', v_tech.avatar_url,
    'id_card_path', v_tech.id_card_path,
    'receipt_paths', v_receipt_paths,
    'category_slug', v_cat_slug,
    'was_publicly_visible', v_was_publicly_visible,
    'had_user_id', (v_tech.user_id IS NOT NULL)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_technician(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_technician(uuid) TO authenticated;

-- 2) Cancel technician subscription manually (sets subscription_ends_at = now() and closes pending requests)
CREATE OR REPLACE FUNCTION public.admin_cancel_technician_subscription(
  p_technician_id uuid,
  p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tech public.technicians%ROWTYPE;
  v_cat_slug text;
  v_cat_active boolean;
  v_area_active boolean;
  v_was_publicly_visible boolean;
  v_new_end timestamptz := now();
  v_note text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  SELECT *
  INTO v_tech
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  SELECT c.slug, c.is_active INTO v_cat_slug, v_cat_active
  FROM public.categories c
  WHERE c.id = v_tech.category_id;

  SELECT a.is_active INTO v_area_active
  FROM public.areas a
  WHERE a.id = v_tech.area_id;

  v_was_publicly_visible := (
    v_tech.verification_status = 'approved'
    AND v_tech.is_active = true
    AND v_tech.subscription_ends_at IS NOT NULL
    AND v_tech.subscription_ends_at > now()
    AND COALESCE(v_cat_active, false) = true
    AND COALESCE(v_area_active, false) = true
  );

  v_note := COALESCE(NULLIF(trim(COALESCE(p_admin_note, '')), ''), 'تم إلغاء الاشتراك يدوياً من الإدارة');

  UPDATE public.subscription_requests
  SET status = 'rejected',
      admin_note = v_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE technician_id = p_technician_id
    AND status = 'pending';

  UPDATE public.technicians
  SET subscription_ends_at = v_new_end
  WHERE id = p_technician_id;

  RETURN jsonb_build_object(
    'subscription_ends_at', v_new_end,
    'category_slug', v_cat_slug,
    'was_publicly_visible', v_was_publicly_visible
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_cancel_technician_subscription(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_technician_subscription(uuid, text) TO authenticated;

-- 3) Tighten is_active = true on subscription_requests INSERT and approve_subscription_request
DROP POLICY IF EXISTS "Technician submits own renewal request" ON public.subscription_requests;
CREATE POLICY "Technician submits own renewal request"
  ON public.subscription_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_technician_exclusive_role())
    AND (select public.is_email_verified())
    AND status = 'pending'
    AND admin_note IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = technician_id
        AND t.user_id = (select auth.uid())
        AND t.is_active = true
        AND t.verification_status = 'approved'
    )
  );

CREATE OR REPLACE FUNCTION public.approve_subscription_request(
  p_request_id uuid,
  p_days integer DEFAULT NULL,
  p_admin_note text DEFAULT NULL
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req public.subscription_requests%ROWTYPE;
  v_effective_days integer;
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  SELECT * INTO v_req
  FROM public.subscription_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Request has already been reviewed';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.technicians t
    WHERE t.id = v_req.technician_id
      AND t.is_active = true
  ) THEN
    RAISE EXCEPTION 'Technician account is suspended';
  END IF;

  v_effective_days := COALESCE(p_days, v_req.requested_days, 30);

  IF p_days IS NOT NULL
     AND p_days IS DISTINCT FROM v_req.requested_days
     AND NULLIF(trim(COALESCE(p_admin_note, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Admin note is required when overriding subscription plan days';
  END IF;

  UPDATE public.subscription_requests
  SET status = 'approved',
      admin_note = p_admin_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = p_request_id;

  v_new_end := public.extend_technician_subscription(v_req.technician_id, v_effective_days);
  RETURN v_new_end;
END;
$$;

-- 4) Allow admins to update subscription_plans (keeping at least one active plan)
GRANT UPDATE (name_ar, duration_days, price_egp, is_active, sort_order) ON public.subscription_plans TO authenticated;

DROP POLICY IF EXISTS "Admins update subscription plans" ON public.subscription_plans;
CREATE POLICY "Admins update subscription plans"
  ON public.subscription_plans FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.guard_subscription_plan_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.is_active = true AND NEW.is_active = false THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.subscription_plans
      WHERE is_active = true AND code <> OLD.code
    ) THEN
      RAISE EXCEPTION 'At least one active subscription plan is required';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_subscription_plan_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_subscription_plan_update ON public.subscription_plans;
CREATE TRIGGER trg_guard_subscription_plan_update
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_subscription_plan_update();

-- 5) Extensible app_settings table + public_app_settings view
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  group_name text NOT NULL CHECK (group_name IN ('contact', 'payment', 'subscriptions', 'general')),
  label_ar text NOT NULL,
  description_ar text,
  value_type text NOT NULL CHECK (value_type IN ('string', 'number', 'boolean', 'phone')),
  is_public boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.app_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE (value, updated_at, updated_by) ON public.app_settings TO authenticated;

DROP POLICY IF EXISTS "Admins manage app settings" ON public.app_settings;
CREATE POLICY "Admins manage app settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE VIEW public.public_app_settings AS
SELECT
  s.key,
  s.value
FROM public.app_settings s
WHERE s.is_public = true;

REVOKE ALL ON public.public_app_settings FROM PUBLIC;
GRANT SELECT ON public.public_app_settings TO anon, authenticated;

INSERT INTO public.app_settings (key, value, group_name, label_ar, description_ar, value_type, is_public, sort_order)
VALUES
  ('admin_phone', '"01019979315"'::jsonb, 'contact', 'رقم هاتف الإدارة', 'يظهر في صفحات التواصل والدعم للعملاء والصنايعية', 'phone', true, 1),
  ('admin_whatsapp', '"201019979315"'::jsonb, 'contact', 'رقم واتساب الإدارة (بالصيغة الدولية)', 'يُستخدم لبناء روابط واتساب المباشرة مثل 2010xxxxxxxx', 'phone', true, 2),
  ('vodafone_cash_number', '"01019979315"'::jsonb, 'payment', 'رقم محفظة فودافون كاش', 'يظهر للصنايعية في صفحة الدفع وتجديد الاشتراك', 'phone', true, 3),
  ('instapay_handle', '""'::jsonb, 'payment', 'حساب أو رابط إنستاباي (InstaPay)', 'عنوان الدفع الفوري الظاهر للصنايعية عند التحويل (اختياري)', 'string', true, 4),
  ('expiring_soon_days', '5'::jsonb, 'subscriptions', 'أيام التنبيه قبل انتهاء الاشتراك', 'عدد الأيام قبل انتهاء الباقة لظهور تنبيه قرب الانتهاء', 'number', true, 5)
ON CONFLICT (key) DO NOTHING;

