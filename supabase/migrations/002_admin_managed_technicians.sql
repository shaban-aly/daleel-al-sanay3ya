-- ============================================================
-- Migration: 002_admin_managed_technicians.sql
-- دعم إضافة صنايعي مباشرة من لوحة الأدمن بدون حساب Auth (Admin-Managed Technician)
-- ============================================================

-- 1) السماح بقيمة NULL للعمودين user_id و id_card_path في جدول technicians
ALTER TABLE public.technicians ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.technicians ALTER COLUMN id_card_path DROP NOT NULL;

-- 2) سياسات التخزين لمخزن avatars: السماح للأدمن بالرفع والتحديث والحذف
CREATE POLICY "Admins upload avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND public.is_admin()
  );

CREATE POLICY "Admins update avatars"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND public.is_admin()
  );

CREATE POLICY "Admins delete avatars"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND public.is_admin()
  );

-- 3) دالة الـ RPC الذرية admin_create_technician
CREATE OR REPLACE FUNCTION public.admin_create_technician(
  p_full_name text,
  p_category_id uuid,
  p_area_id uuid,
  p_phone text,
  p_whatsapp text,
  p_bio text DEFAULT NULL,
  p_avatar_url text DEFAULT NULL,
  p_subscription_days int DEFAULT 30
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_subscription_days < 0 OR p_subscription_days > 365 THEN
    RAISE EXCEPTION 'Invalid subscription days (must be between 0 and 365)';
  END IF;

  INSERT INTO public.technicians (
    user_id,
    full_name,
    category_id,
    area_id,
    phone,
    whatsapp,
    bio,
    avatar_url,
    id_card_path,
    verification_status,
    is_active,
    subscription_ends_at
  ) VALUES (
    NULL,
    p_full_name,
    p_category_id,
    p_area_id,
    p_phone,
    p_whatsapp,
    p_bio,
    p_avatar_url,
    NULL,
    'approved',
    true,
    CASE
      WHEN p_subscription_days > 0 THEN now() + make_interval(days => p_subscription_days)
      ELSE NULL
    END
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;
