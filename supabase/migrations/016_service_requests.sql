-- ============================================================
-- Migration: 016_service_requests.sql
-- Project: دليل الصنايعية (Request a Technician via Platform)
-- Scope:
--   1) Create public.service_requests table and constraints
--   2) Add query & rate-limit indexes
--   3) Add updated_at trigger and BEFORE INSERT guard/rate-limit trigger
--   4) Configure RLS & granular privileges
--   5) Add SECURITY DEFINER RPC public.submit_service_request
-- ============================================================

-- 1) Table: public.service_requests
CREATE TABLE IF NOT EXISTS public.service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text NOT NULL UNIQUE,
  client_name text NOT NULL
    CHECK (char_length(trim(client_name)) BETWEEN 2 AND 100),
  client_phone text NOT NULL
    CHECK (client_phone ~ '^01[0125][0-9]{8}$'),
  category_id uuid NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  custom_category text NULL
    CHECK (custom_category IS NULL OR char_length(trim(custom_category)) BETWEEN 2 AND 100),
  area_id uuid NOT NULL REFERENCES public.areas(id) ON DELETE RESTRICT,
  description text NULL
    CHECK (description IS NULL OR char_length(trim(description)) <= 1000),
  preferred_time text NOT NULL
    CHECK (preferred_time IN ('today', 'tomorrow', 'asap')),
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'completed', 'cancelled')),
  admin_note text NULL
    CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000),
  reviewed_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_service_requests_category_xor_custom
    CHECK (
      (category_id IS NOT NULL AND custom_category IS NULL)
      OR (category_id IS NULL AND custom_category IS NOT NULL)
    )
);

COMMENT ON TABLE public.service_requests IS 'طلبات العملاء لترشيح صنايعي مناسب عبر المنصة وإدارتها في لوحة الأدمن';

-- 2) Indexes
CREATE INDEX IF NOT EXISTS idx_service_requests_status_created
  ON public.service_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_created
  ON public.service_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_phone_created
  ON public.service_requests (client_phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_category_area
  ON public.service_requests (category_id, area_id)
  WHERE category_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_service_requests_reviewed_by
  ON public.service_requests (reviewed_by)
  WHERE reviewed_by IS NOT NULL;

-- 3) Triggers & Guard Function
CREATE TRIGGER trg_service_requests_updated_at
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_service_request_guards()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_recent_count integer;
BEGIN
  IF NEW.id IS NULL THEN
    NEW.id := gen_random_uuid();
  END IF;

  IF NEW.client_name IS NOT NULL THEN
    NEW.client_name := trim(NEW.client_name);
  END IF;

  NEW.custom_category := NULLIF(trim(NEW.custom_category), '');
  NEW.description := NULLIF(trim(NEW.description), '');

  IF NEW.reference_code IS NULL OR trim(NEW.reference_code) = '' THEN
    NEW.reference_code := 'REQ-' || upper(substr(replace(NEW.id::text, '-', ''), 1, 8));
  END IF;

  IF NEW.category_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.categories c
      WHERE c.id = NEW.category_id
        AND c.is_active = true
    ) THEN
      RAISE EXCEPTION 'Invalid or inactive category';
    END IF;
  END IF;

  IF NEW.area_id IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.areas a
    WHERE a.id = NEW.area_id
      AND a.is_active = true
  ) THEN
    RAISE EXCEPTION 'Invalid or inactive area';
  END IF;

  IF NEW.client_phone IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('service_request_rate:' || NEW.client_phone));
  END IF;

  SELECT COUNT(*)::integer
  INTO v_recent_count
  FROM public.service_requests
  WHERE client_phone = NEW.client_phone
    AND created_at > now() - interval '10 minutes';

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please try again later.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_service_request_guards() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_service_requests_guards
  BEFORE INSERT ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_service_request_guards();

-- 4) RLS & Grants
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.service_requests FROM PUBLIC;
GRANT INSERT ON public.service_requests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.service_requests TO authenticated;

CREATE POLICY "Anyone can submit a new service request"
  ON public.service_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND admin_note IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

CREATE POLICY "Admins read all service requests"
  ON public.service_requests FOR SELECT
  TO authenticated
  USING ((select public.is_admin()));

CREATE POLICY "Admins update service requests"
  ON public.service_requests FOR UPDATE
  TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));

CREATE POLICY "Admins delete service requests"
  ON public.service_requests FOR DELETE
  TO authenticated
  USING ((select public.is_admin()));

-- 5) Safe SECURITY DEFINER RPC: public.submit_service_request
CREATE OR REPLACE FUNCTION public.submit_service_request(
  p_client_name text,
  p_client_phone text,
  p_category_id uuid DEFAULT NULL,
  p_custom_category text DEFAULT NULL,
  p_area_id uuid DEFAULT NULL,
  p_preferred_time text DEFAULT 'asap',
  p_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_client_name text;
  v_client_phone text;
  v_custom_category text;
  v_preferred_time text;
  v_description text;
  v_id uuid;
  v_ref text;
BEGIN
  IF p_area_id IS NULL THEN
    RAISE EXCEPTION 'Area is required';
  END IF;

  v_client_name := trim(p_client_name);
  v_client_phone := trim(p_client_phone);
  v_custom_category := NULLIF(trim(p_custom_category), '');
  v_preferred_time := COALESCE(NULLIF(trim(p_preferred_time), ''), 'asap');
  v_description := NULLIF(trim(p_description), '');

  INSERT INTO public.service_requests (
    client_name,
    client_phone,
    category_id,
    custom_category,
    area_id,
    preferred_time,
    description,
    status
  )
  VALUES (
    v_client_name,
    v_client_phone,
    p_category_id,
    v_custom_category,
    p_area_id,
    v_preferred_time,
    v_description,
    'new'
  )
  RETURNING id, reference_code
  INTO v_id, v_ref;

  RETURN jsonb_build_object(
    'id', v_id,
    'reference_code', v_ref
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_service_request(text, text, uuid, text, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_service_request(text, text, uuid, text, uuid, text, text) TO anon, authenticated;
