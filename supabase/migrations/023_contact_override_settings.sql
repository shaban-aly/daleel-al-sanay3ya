-- ============================================================
-- Migration: 023_contact_override_settings.sql
-- Project: دليل الصنايعية
-- Scope:
--   1) Expand app_settings.value_type CHECK constraint to include 'phone_list'
--   2) Seed contact override settings (is_public = false)
--   3) Add bypass_contact_override on public.technicians & harden protect_technician_fields()
--   4) Add validate_contact_override_numbers() & guard_contact_override_settings() trigger
--   5) Add atomic admin RPCs: admin_update_contact_override() & admin_set_technician_contact_override()
--   6) Update public.public_technicians view (19th column: is_contact_overridden)
--   7) Update public.track_technician_event() to skip call/whatsapp click increments when overridden
-- ============================================================

-- ============================================================
-- 1) Expand app_settings.value_type CHECK constraint
-- ============================================================
ALTER TABLE public.app_settings DROP CONSTRAINT IF EXISTS app_settings_value_type_check;
ALTER TABLE public.app_settings ADD CONSTRAINT app_settings_value_type_check
  CHECK (value_type IN ('string', 'number', 'boolean', 'phone', 'phone_list'));

-- ============================================================
-- 2) Insert contact override settings (is_public = false so anon cannot read override numbers)
-- ============================================================
INSERT INTO public.app_settings (
  key,
  value,
  group_name,
  label_ar,
  description_ar,
  value_type,
  is_public,
  sort_order
)
VALUES
  (
    'technician_contact_override_enabled',
    'false'::jsonb,
    'contact',
    'تحويل اتصالات الفنيين لأرقام الإدارة',
    'عند التفعيل يتم استبدال أرقام الفنيين في الدليل العام بتوزيع عشوائي من الأرقام المضافة أدناه (باستثناء الفنيين المفعّل لهم الاستقبال المباشر)',
    'boolean',
    false,
    6
  ),
  (
    'technician_contact_override_numbers',
    '[]'::jsonb,
    'contact',
    'أرقام الإدارة البديلة للتواصل',
    'قائمة مرنة من أرقام الموبايل المصرية (رقم أو أكثر) تتوزع تلقائياً على الفنيين عند تفعيل الميزة',
    'phone_list',
    false,
    7
  )
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- 3) Add bypass_contact_override on public.technicians & protect it
-- ============================================================
ALTER TABLE public.technicians
  ADD COLUMN IF NOT EXISTS bypass_contact_override boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.protect_technician_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF (NEW.avg_rating IS DISTINCT FROM OLD.avg_rating
      OR NEW.reviews_count IS DISTINCT FROM OLD.reviews_count)
     AND current_setting('app.allow_rating_sync', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Not authorized to modify rating statistics';
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.last_expiry_reminder_at IS DISTINCT FROM OLD.last_expiry_reminder_at
     OR NEW.bypass_contact_override IS DISTINCT FROM OLD.bypass_contact_override THEN
    RAISE EXCEPTION 'Not authorized to modify subscription or account status fields';
  END IF;

  IF OLD.verification_status = 'approved'
     AND (
       NEW.id_card_path IS DISTINCT FROM OLD.id_card_path
       OR NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.category_id IS DISTINCT FROM OLD.category_id
     ) THEN
    RAISE EXCEPTION 'Verified identity fields and ID card are locked after approval';
  END IF;

  IF OLD.verification_status = 'rejected'
     AND NEW.id_card_path IS DISTINCT FROM OLD.id_card_path THEN
    NEW.verification_status := 'pending';
    NEW.rejection_reason := NULL;
  ELSE
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Not authorized to modify verification status';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_technician_fields() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Technician creates own profile" ON public.technicians;
CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_technician_exclusive_role())
    AND verification_status = 'pending'
    AND rejection_reason IS NULL
    AND subscription_ends_at IS NULL
    AND is_active = true
    AND is_verified = false
    AND last_expiry_reminder_at IS NULL
    AND bypass_contact_override = false
    AND avg_rating = 0
    AND reviews_count = 0
  );

-- ============================================================
-- 4) Helper validation function & guard trigger on public.app_settings
-- ============================================================
CREATE OR REPLACE FUNCTION public.validate_contact_override_numbers(p_numbers jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_len integer;
  v_total integer;
  v_valid integer;
  v_distinct integer;
BEGIN
  IF p_numbers IS NULL OR jsonb_typeof(p_numbers) <> 'array' THEN
    RETURN false;
  END IF;

  v_len := jsonb_array_length(p_numbers);
  IF v_len < 0 OR v_len > 50 THEN
    RETURN false;
  END IF;

  IF v_len = 0 THEN
    RETURN true;
  END IF;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (
      WHERE jsonb_typeof(elem) = 'string'
        AND (elem #>> '{}') ~ '^01[0125][0-9]{8}$'
    ),
    COUNT(DISTINCT (elem #>> '{}'))
  INTO v_total, v_valid, v_distinct
  FROM jsonb_array_elements(p_numbers) AS elem;

  RETURN v_total = v_len AND v_valid = v_len AND v_distinct = v_len;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_contact_override_numbers(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_contact_override_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_numbers jsonb;
  v_enabled jsonb;
BEGIN
  IF NEW.key NOT IN ('technician_contact_override_enabled', 'technician_contact_override_numbers') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND current_setting('app.allow_contact_override_update', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Use admin_update_contact_override() to update contact override settings';
  END IF;

  IF NEW.key = 'technician_contact_override_enabled' THEN
    IF NEW.value IS NULL OR jsonb_typeof(NEW.value) <> 'boolean' THEN
      RAISE EXCEPTION 'technician_contact_override_enabled must be a JSON boolean';
    END IF;

    IF NEW.value = 'true'::jsonb THEN
      SELECT s.value
      INTO v_numbers
      FROM public.app_settings s
      WHERE s.key = 'technician_contact_override_numbers';

      IF v_numbers IS NULL
         OR jsonb_typeof(v_numbers) <> 'array'
         OR jsonb_array_length(v_numbers) < 1 THEN
        RAISE EXCEPTION 'At least one valid phone number is required to enable contact override';
      END IF;
    END IF;
  END IF;

  IF NEW.key = 'technician_contact_override_numbers' THEN
    IF NOT public.validate_contact_override_numbers(NEW.value) THEN
      RAISE EXCEPTION 'Invalid contact override numbers list';
    END IF;

    IF jsonb_array_length(NEW.value) < 1 THEN
      SELECT s.value
      INTO v_enabled
      FROM public.app_settings s
      WHERE s.key = 'technician_contact_override_enabled';

      IF v_enabled = 'true'::jsonb THEN
        RAISE EXCEPTION 'Cannot clear contact override numbers while contact override is enabled';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_contact_override_settings() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_contact_override_settings ON public.app_settings;
CREATE TRIGGER trg_guard_contact_override_settings
  BEFORE INSERT OR UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_contact_override_settings();

-- ============================================================
-- 5) Atomic Admin RPCs for contact override management
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_contact_override(
  p_enabled boolean,
  p_numbers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_enabled IS NULL THEN
    RAISE EXCEPTION 'Override enabled flag is required';
  END IF;

  IF NOT public.validate_contact_override_numbers(p_numbers) THEN
    RAISE EXCEPTION 'Invalid contact override numbers list';
  END IF;

  IF p_enabled = true AND jsonb_array_length(p_numbers) < 1 THEN
    RAISE EXCEPTION 'At least one valid phone number is required to enable contact override';
  END IF;

  PERFORM set_config('app.allow_contact_override_update', 'on', true);

  IF p_enabled = true THEN
    UPDATE public.app_settings
    SET value = p_numbers,
        updated_by = auth.uid(),
        updated_at = now()
    WHERE key = 'technician_contact_override_numbers';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Setting technician_contact_override_numbers not found';
    END IF;

    UPDATE public.app_settings
    SET value = to_jsonb(p_enabled),
        updated_by = auth.uid(),
        updated_at = now()
    WHERE key = 'technician_contact_override_enabled';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Setting technician_contact_override_enabled not found';
    END IF;
  ELSE
    UPDATE public.app_settings
    SET value = to_jsonb(p_enabled),
        updated_by = auth.uid(),
        updated_at = now()
    WHERE key = 'technician_contact_override_enabled';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Setting technician_contact_override_enabled not found';
    END IF;

    UPDATE public.app_settings
    SET value = p_numbers,
        updated_by = auth.uid(),
        updated_at = now()
    WHERE key = 'technician_contact_override_numbers';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Setting technician_contact_override_numbers not found';
    END IF;
  END IF;

  PERFORM set_config('app.allow_contact_override_update', 'off', true);

  RETURN jsonb_build_object(
    'enabled', p_enabled,
    'numbers', p_numbers
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_contact_override(boolean, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_contact_override(boolean, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_technician_contact_override(
  p_technician_id uuid,
  p_bypass_contact_override boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_category_id uuid;
  v_area_id uuid;
  v_verification_status text;
  v_is_active boolean;
  v_subscription_ends_at timestamptz;
  v_cat_slug text;
  v_cat_active boolean;
  v_area_active boolean;
  v_is_publicly_visible boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL OR p_bypass_contact_override IS NULL THEN
    RAISE EXCEPTION 'Technician ID and bypass flag are required';
  END IF;

  SELECT
    t.category_id,
    t.area_id,
    t.verification_status,
    t.is_active,
    t.subscription_ends_at
  INTO
    v_category_id,
    v_area_id,
    v_verification_status,
    v_is_active,
    v_subscription_ends_at
  FROM public.technicians t
  WHERE t.id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  SELECT c.slug, c.is_active
  INTO v_cat_slug, v_cat_active
  FROM public.categories c
  WHERE c.id = v_category_id;

  SELECT a.is_active
  INTO v_area_active
  FROM public.areas a
  WHERE a.id = v_area_id;

  v_is_publicly_visible := (
    v_verification_status = 'approved'
    AND v_is_active = true
    AND v_subscription_ends_at IS NOT NULL
    AND v_subscription_ends_at > now()
    AND COALESCE(v_cat_active, false) = true
    AND COALESCE(v_area_active, false) = true
  );

  UPDATE public.technicians
  SET bypass_contact_override = p_bypass_contact_override
  WHERE id = p_technician_id;

  RETURN jsonb_build_object(
    'id', p_technician_id,
    'bypass_contact_override', p_bypass_contact_override,
    'category_slug', v_cat_slug,
    'is_publicly_visible', v_is_publicly_visible
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_technician_contact_override(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_technician_contact_override(uuid, boolean) TO authenticated;

-- ============================================================
-- 6) Update public.public_technicians view (19th column: is_contact_overridden)
--    Preserves security_definer view context intentionally so anon/authenticated
--    read only approved, active, unexpired listings with masked/overridden contact
--    numbers when override is active, without reading app_settings or id_card_path.
-- ============================================================
CREATE OR REPLACE VIEW public.public_technicians AS
SELECT
  t.id,
  t.full_name,
  t.category_id,
  c.name AS category_name,
  t.area_id,
  a.name AS area_name,
  CASE
    WHEN ov.apply_override AND ov.picked_phone IS NOT NULL THEN ov.picked_phone
    ELSE t.phone
  END AS phone,
  CASE
    WHEN ov.apply_override AND ov.picked_phone IS NOT NULL THEN '2' || ov.picked_phone
    ELSE t.whatsapp
  END AS whatsapp,
  t.bio,
  t.avatar_url,
  t.created_at,
  c.technician_title AS category_technician_title,
  c.plural_title AS category_plural_title,
  c.short_name AS category_short_name,
  t.avg_rating,
  t.reviews_count,
  c.slug AS category_slug,
  t.is_verified,
  ov.apply_override AS is_contact_overridden
FROM public.technicians t
JOIN public.categories c ON c.id = t.category_id AND c.is_active = true
JOIN public.areas a ON a.id = t.area_id AND a.is_active = true
CROSS JOIN (
  SELECT
    (
      COALESCE(s_en.value = 'true'::jsonb, false)
      AND s_num.value IS NOT NULL
      AND jsonb_typeof(s_num.value) = 'array'
      AND jsonb_array_length(s_num.value) > 0
    ) AS is_override_active,
    COALESCE(s_num.value, '[]'::jsonb) AS override_numbers,
    CASE
      WHEN s_num.value IS NOT NULL AND jsonb_typeof(s_num.value) = 'array'
      THEN jsonb_array_length(s_num.value)
      ELSE 0
    END AS numbers_count
  FROM (SELECT 1) AS _seed
  LEFT JOIN public.app_settings s_en ON s_en.key = 'technician_contact_override_enabled'
  LEFT JOIN public.app_settings s_num ON s_num.key = 'technician_contact_override_numbers'
) cfg
CROSS JOIN LATERAL (
  SELECT
    (cfg.is_override_active AND t.bypass_contact_override = false) AS apply_override,
    CASE
      WHEN cfg.is_override_active AND t.bypass_contact_override = false THEN
        cfg.override_numbers ->> ((abs(hashtext(t.id::text)::bigint) % GREATEST(cfg.numbers_count, 1))::integer)
      ELSE NULL
    END AS picked_phone
) ov
WHERE t.verification_status = 'approved'
  AND t.is_active = true
  AND t.subscription_ends_at IS NOT NULL
  AND t.subscription_ends_at > now();

REVOKE ALL ON public.public_technicians FROM PUBLIC;
GRANT SELECT ON public.public_technicians TO anon, authenticated;

-- ============================================================
-- 7) Update public.track_technician_event() to ignore phone/whatsapp clicks
--    while contact override is active for the target technician
-- ============================================================
CREATE OR REPLACE FUNCTION public.track_technician_event(
  p_technician_id uuid,
  p_event_type text,
  p_tracking_secret text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_expected_secret text;
  v_today date;
  v_is_contact_overridden boolean;
BEGIN
  SELECT value
  INTO v_expected_secret
  FROM private.app_secrets
  WHERE key = 'TRACKING_SECRET';

  IF NULLIF(v_expected_secret, '') IS NULL
     OR p_tracking_secret IS NULL
     OR p_tracking_secret <> v_expected_secret THEN
    RAISE EXCEPTION 'Unauthorized tracking request';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  IF p_event_type NOT IN ('profile_view', 'phone_click', 'whatsapp_click') THEN
    RAISE EXCEPTION 'Invalid event type';
  END IF;

  SELECT pt.is_contact_overridden
  INTO v_is_contact_overridden
  FROM public.public_technicians pt
  WHERE pt.id = p_technician_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF p_event_type IN ('phone_click', 'whatsapp_click')
     AND COALESCE(v_is_contact_overridden, false) = true THEN
    RETURN;
  END IF;

  v_today := (now() AT TIME ZONE 'Africa/Cairo')::date;

  INSERT INTO public.technician_daily_stats (
    technician_id,
    stat_date,
    views_count,
    call_clicks,
    whatsapp_clicks,
    last_view_at,
    last_call_at,
    last_whatsapp_at
  )
  VALUES (
    p_technician_id,
    v_today,
    CASE WHEN p_event_type = 'profile_view' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'phone_click' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'whatsapp_click' THEN 1 ELSE 0 END,
    CASE WHEN p_event_type = 'profile_view' THEN now() ELSE NULL END,
    CASE WHEN p_event_type = 'phone_click' THEN now() ELSE NULL END,
    CASE WHEN p_event_type = 'whatsapp_click' THEN now() ELSE NULL END
  )
  ON CONFLICT (technician_id, stat_date)
  DO UPDATE SET
    views_count = public.technician_daily_stats.views_count + EXCLUDED.views_count,
    call_clicks = public.technician_daily_stats.call_clicks + EXCLUDED.call_clicks,
    whatsapp_clicks = public.technician_daily_stats.whatsapp_clicks + EXCLUDED.whatsapp_clicks,
    last_view_at = COALESCE(EXCLUDED.last_view_at, public.technician_daily_stats.last_view_at),
    last_call_at = COALESCE(EXCLUDED.last_call_at, public.technician_daily_stats.last_call_at),
    last_whatsapp_at = COALESCE(EXCLUDED.last_whatsapp_at, public.technician_daily_stats.last_whatsapp_at);
END;
$$;

REVOKE ALL ON FUNCTION public.track_technician_event(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_technician_event(uuid, text, text) TO anon, authenticated;
