-- ============================================================
-- SCHEMA.sql — دليل الصنايعية (الخط الأساسي الموحّد: Migrations 001–012 + المرحلة الأولى Migrations 013–015 + طلبات الفنيين Migration 016)
-- ينطبق على التطبيقات الثلاثة في الـ Monorepo:
--   1) admin-app      (بورت 3001 - لوحة تحكم الإدارة وتدقيق الوثائق والاشتراكات والتقييمات والعملاء وطلبات الفنيين)
--   2) client-app     (بورت 3000 - الدليل العام للعملاء مع مصادقة اختيارية للتقييمات وطلب فني عبر المنصة وتتبع التفاعل بدون كوكيز)
--   3) technician-app (بورت 3002 - بوابة الصنايعية: تسجيل، إكمال بيانات، إحصائيات، وتجديد الاشتراك بالباقات)
-- ملاحظة: العناصر المضافة أو المعدّلة في المرحلة الأولى موسومة بوضوح بتعليقات [Stage 1 Target: Migrations 013–014].
-- ============================================================

-- 0) الإضافات المطلوبة (Extensions)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1) الأنواع الثابتة (Enums)
CREATE TYPE public.verification_status_enum AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.request_status_enum AS ENUM ('pending', 'approved', 'rejected');

-- 2) جدول الأدمن ودالة التحقق من الصلاحية
-- يُضاف الأدمن يدوياً لمرة واحدة من SQL Editor لضمان عدم تسجيل أي شخص كأدمن من التطبيق
CREATE TABLE public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE POLICY "Admins can view admin list"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- 3) جدول المهن (Categories)
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  icon text,
  technician_title text, -- لقب الفني المفرد لكروت الفنيين (مثال: 'سباك'، 'فني تكييف')
  plural_title text,     -- مسمى الجمع لعناوين القوائم وصفحات التصنيف (مثال: 'سباكين'، 'فنيي تكييف')
  short_name text,       -- الاسم المختصر لشارات وفلاتر الموبايل (مثال: 'سباكة'، 'تكييف')
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- لو حبيت تضيف ادمين
-- INSERT INTO public.admin_users (user_id) VALUES ('ضع-الـ-UUID-هنا');

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- (Migration 010: حصر سياسة القراءة العامة على is_active = true لتفادي استدعاء is_admin() لغير المصرح لهم)
CREATE POLICY "Anyone can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4) جدول المناطق (Areas)
CREATE TABLE public.areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.areas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active areas"
  ON public.areas FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins manage areas"
  ON public.areas FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5) جدول الصنايعية (Technicians)
-- منطقة واحدة فقط لكل صنايعي + صورة وجه البطاقة فقط
CREATE TABLE public.technicians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL للصنايعية المضافين إدارياً
  full_name text NOT NULL,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  area_id uuid NOT NULL REFERENCES public.areas(id) ON DELETE RESTRICT,
  phone text NOT NULL,
  whatsapp text NOT NULL,
  bio text,
  avatar_url text,
  id_card_path text, -- مسار الصورة داخل Private Bucket (id-cards) أو NULL إذا أُضيف إدارياً
  verification_status public.verification_status_enum NOT NULL DEFAULT 'pending',
  rejection_reason text,
  subscription_ends_at timestamptz, -- NULL حتى يفعّل الأدمن الاشتراك
  is_active boolean NOT NULL DEFAULT true,
  -- [Stage 1 Target: Migration 013] فصل شارة التوثيق اليدوي وموعد آخر تذكير بالانتهاء
  is_verified boolean NOT NULL DEFAULT false,
  last_expiry_reminder_at timestamptz NULL,
  -- [Migration 023] استثناء فردي من توجيه الاتصالات لأرقام الإدارة
  bypass_contact_override boolean NOT NULL DEFAULT false,
  avg_rating numeric(3,2) NOT NULL DEFAULT 0,
  reviews_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_technicians_area_id
  ON public.technicians (area_id);

CREATE INDEX idx_technicians_directory
  ON public.technicians (category_id, area_id)
  WHERE verification_status = 'approved' AND is_active = true;

CREATE INDEX idx_technicians_status
  ON public.technicians (verification_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_technicians_full_name_trgm
  ON public.technicians USING gin (full_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_technicians_bio_trgm
  ON public.technicians USING gin (bio gin_trgm_ops);

-- [Stage 1 Target: Migration 013] فهرس ترتيب التقييم مع أسبقية is_verified عند التساوي
CREATE INDEX IF NOT EXISTS idx_technicians_category_rating_sort
  ON public.technicians (category_id, avg_rating DESC, is_verified DESC, reviews_count DESC, created_at DESC, id DESC)
  WHERE verification_status = 'approved' AND is_active = true;

ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;

-- تحديث updated_at تلقائياً (Migration 010: search_path + revoke)
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_technicians_updated_at
  BEFORE UPDATE ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- حماية الحقول الحساسة من تعديل الصنايعي + قفل البطاقة والاسم والمهنة بعد القبول
-- [Stage 1 Target: Migration 013] منع تعديل is_verified و last_expiry_reminder_at وقفل full_name و category_id بعد القبول
CREATE OR REPLACE FUNCTION public.protect_technician_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- الأدمن له صلاحية تعديل كل الحقول
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- السماح بتحديث إحصائيات التقييم فقط عبر تريجر المزامنة الداخلي
  IF (NEW.avg_rating IS DISTINCT FROM OLD.avg_rating
      OR NEW.reviews_count IS DISTINCT FROM OLD.reviews_count)
     AND current_setting('app.allow_rating_sync', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Not authorized to modify rating statistics';
  END IF;

  -- منع الصنايعي من تغيير ملكية الحساب أو الاشتراك أو حالة التفعيل أو شارة التوثيق أو توقيت التذكير
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.last_expiry_reminder_at IS DISTINCT FROM OLD.last_expiry_reminder_at
     OR NEW.bypass_contact_override IS DISTINCT FROM OLD.bypass_contact_override THEN
    RAISE EXCEPTION 'Not authorized to modify subscription or account status fields';
  END IF;

  -- منع تغيير صورة البطاقة أو الاسم أو المهنة بعد القبول
  IF OLD.verification_status = 'approved'
     AND (
       NEW.id_card_path IS DISTINCT FROM OLD.id_card_path
       OR NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.category_id IS DISTINCT FROM OLD.category_id
     ) THEN
    RAISE EXCEPTION 'Verified identity fields and ID card are locked after approval';
  END IF;

  -- إذا كان مرفوضاً وأعاد رفع البطاقة، ترجع الحالة تلقائياً إلى قيد المراجعة
  IF OLD.verification_status = 'rejected'
     AND NEW.id_card_path IS DISTINCT FROM OLD.id_card_path THEN
    NEW.verification_status := 'pending';
    NEW.rejection_reason := NULL;
  ELSE
    -- منع الصنايعي من تغيير حالة التوثيق أو سبب الرفض بنفسه
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Not authorized to modify verification status';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_technician_fields() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_protect_technician_fields
  BEFORE UPDATE ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_technician_fields();

-- سياسات الحماية لجدول الصنايعية (الزائر لا يقرأ هذا الجدول مباشرة)
-- ملاحظة: سياسة INSERT ("Technician creates own profile") تُنشأ في القسم 11 بعد تعريف دوال العزل الثلاثي للأدوار
CREATE POLICY "Technician reads own profile or Admin reads all"
  ON public.technicians FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

CREATE POLICY "Technician updates own profile or Admin updates all"
  ON public.technicians FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()))
  WITH CHECK (user_id = (select auth.uid()) OR (select public.is_admin()));

CREATE POLICY "Admins can delete technician"
  ON public.technicians FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 6) العرض العام للعملاء (Public Directory View)
-- يُستخدم حصرياً في صفحات العميل داخل client-app لضمان إخفاء id_card_path والحسابات غير النشطة
-- ملاحظة أمنية: هذا الـ View يعمل بـ SECURITY DEFINER (سياق postgres) عمداً:
--   - يتيح للـ anon قراءة بيانات الصنايعية الموثّقين بدون GRANT على جدول technicians.
--   - يضمن إخفاء id_card_path وكل الحسابات غير المؤهلة بشكل مطلق بغض النظر عن RLS.
--   - أي تعديل على WHERE conditions هنا هو خط الدفاع الأول للخصوصية — لا تعدّله بدون مراجعة.
-- [Stage 1 Target: Migration 013 + Migration 023] إضافة t.is_verified (18) و is_contact_overridden (19) مع تغطية الأرقام عند التفعيل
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

GRANT SELECT ON public.public_technicians TO anon, authenticated;

-- دوال التجميع العامة للدليل العام (client-app)
CREATE OR REPLACE FUNCTION public.get_public_category_counts()
RETURNS TABLE (category_id uuid, technician_count integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT
    pt.category_id,
    COUNT(*)::integer AS technician_count
  FROM public.public_technicians pt
  GROUP BY pt.category_id;
$$;

REVOKE ALL ON FUNCTION public.get_public_category_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_category_counts() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_category_available_areas(p_category_id uuid)
RETURNS TABLE (id uuid, name text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT DISTINCT
    pt.area_id AS id,
    pt.area_name AS name
  FROM public.public_technicians pt
  WHERE pt.category_id = p_category_id
  ORDER BY pt.area_name ASC, pt.area_id ASC;
$$;

REVOKE ALL ON FUNCTION public.get_category_available_areas(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_category_available_areas(uuid) TO anon, authenticated;

-- 7) جدول باقات الاشتراك وطلبات تجديد الاشتراك (subscription_plans + subscription_requests)
-- [Stage 1 Target: Migrations 013–014]
CREATE TABLE public.subscription_plans (
  code text PRIMARY KEY CHECK (code IN ('1m', '3m', '6m', '1y')),
  name_ar text NOT NULL,
  duration_days integer NOT NULL CHECK (duration_days > 0),
  price_egp integer NOT NULL CHECK (price_egp > 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.subscription_plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.subscription_plans TO authenticated;
GRANT UPDATE (name_ar, duration_days, price_egp, is_active, sort_order) ON public.subscription_plans TO authenticated;

CREATE POLICY "Authenticated users read subscription plans"
  ON public.subscription_plans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins update subscription plans"
  ON public.subscription_plans FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- في Migration 013 تُزرع '1m' مفعلة و '3m'/'6m'/'1y' معطلة (is_active = false) حتى نشر admin-app في Stage 4،
-- ثم تفعّلها Migration 014 لتصبح جميعها is_active = true:
INSERT INTO public.subscription_plans (code, name_ar, duration_days, price_egp, is_active, sort_order)
VALUES
  ('1m', 'شهر واحد', 30, 500, true, 1),
  ('3m', '3 أشهر', 90, 1350, true, 2),
  ('6m', '6 أشهر', 180, 2400, true, 3),
  ('1y', 'سنة كاملة', 365, 4200, true, 4)
ON CONFLICT (code) DO NOTHING;

-- [Migration 017] View قراءة عام وآمن للباقات المفعّلة فقط (للصفحة التعريفية العامة `/` في technician-app)
-- يبقي جدول public.subscription_plans مقفولاً على authenticated فقط، ويُتيح لـ anon و authenticated
-- قراءة بيانات العرض العامة للباقات النشطة حصراً (is_active = true).
CREATE OR REPLACE VIEW public.public_subscription_plans AS
SELECT
  sp.code,
  sp.name_ar,
  sp.duration_days,
  sp.price_egp,
  sp.sort_order
FROM public.subscription_plans sp
WHERE sp.is_active = true;

REVOKE ALL ON public.public_subscription_plans FROM PUBLIC;
GRANT SELECT ON public.public_subscription_plans TO anon, authenticated;

CREATE TABLE public.subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receipt_path text NOT NULL, -- مسار الصورة داخل Private Bucket (receipts)
  note text,
  -- [Stage 1 Target: Migration 013] أعمدة الباقة ولقطة المدة والمبلغ المتوقع (تقبل NULL للصفوف التاريخية)
  plan_code text REFERENCES public.subscription_plans(code),
  requested_days integer,
  expected_amount_egp integer,
  status public.request_status_enum NOT NULL DEFAULT 'pending',
  admin_note text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscription_requests_status
  ON public.subscription_requests (status, created_at DESC);

CREATE INDEX idx_subscription_requests_tech
  ON public.subscription_requests (technician_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_subscription_requests_user_id
  ON public.subscription_requests (user_id);

CREATE INDEX IF NOT EXISTS idx_subscription_requests_plan_code
  ON public.subscription_requests (plan_code);

CREATE INDEX IF NOT EXISTS idx_subscription_requests_reviewed_by
  ON public.subscription_requests (reviewed_by);

-- يمنع وجود أكثر من طلب pending واحد لنفس الصنايعي في وقت واحد (حماية DB + UI)
CREATE UNIQUE INDEX idx_one_pending_per_technician
  ON public.subscription_requests (technician_id)
  WHERE status = 'pending';

-- [Stage 1 Target: Migration 013] تثبيت مدة وسعر الباقة النشطة تلقائياً من السيرفر عند الإدراج
CREATE OR REPLACE FUNCTION public.snapshot_subscription_request_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_plan public.subscription_plans%ROWTYPE;
BEGIN
  IF NEW.plan_code IS NULL THEN
    RAISE EXCEPTION 'Subscription plan code is required';
  END IF;

  SELECT *
  INTO v_plan
  FROM public.subscription_plans
  WHERE code = NEW.plan_code
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or inactive subscription plan: %', NEW.plan_code;
  END IF;

  NEW.requested_days := v_plan.duration_days;
  NEW.expected_amount_egp := v_plan.price_egp;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.snapshot_subscription_request_plan() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_snapshot_subscription_request_plan
  BEFORE INSERT ON public.subscription_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.snapshot_subscription_request_plan();

ALTER TABLE public.subscription_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Technician reads own requests or Admin reads all"
  ON public.subscription_requests FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- (Migration 010 + Stage 1 Target Migration 013: منع تزوير حقول المراجعة وتقييد الإرسال بالدور الحصري والبريد المؤكد)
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

CREATE POLICY "Admins update subscription requests"
  ON public.subscription_requests FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8) دوال الأدمن والصنايعية الجاهزة (RPC Functions)

-- أ) تمديد اشتراك يدوي (لمن دفع عبر واتساب أو التفعيل الأول)
CREATE OR REPLACE FUNCTION public.extend_technician_subscription(
  p_technician_id uuid,
  p_days integer DEFAULT 30
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  IF p_days IS NULL OR p_days <= 0 OR p_days > 365 THEN
    RAISE EXCEPTION 'Invalid duration days';
  END IF;

  PERFORM 1
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.subscription_requests
    WHERE technician_id = p_technician_id
      AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Pending subscription request exists';
  END IF;

  UPDATE public.technicians
  SET subscription_ends_at = GREATEST(COALESCE(subscription_ends_at, now()), now())
                             + make_interval(days => p_days)
  WHERE id = p_technician_id
  RETURNING subscription_ends_at INTO v_new_end;

  RETURN v_new_end;
END;
$$;

REVOKE ALL ON FUNCTION public.extend_technician_subscription(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.extend_technician_subscription(uuid, integer) TO authenticated;

-- ب) قبول طلب إيصال مرفوع وتمديد الاشتراك وفق الباقة (أو التعديل اليدوي بملاحظة إلزامية)
-- [Stage 1 Target: Migration 013]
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

REVOKE ALL ON FUNCTION public.approve_subscription_request(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_subscription_request(uuid, integer, text) TO authenticated;

-- ج) رفض طلب إيصال مرفوع مع ذكر السبب
CREATE OR REPLACE FUNCTION public.reject_subscription_request(
  p_request_id uuid,
  p_admin_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  UPDATE public.subscription_requests
  SET status = 'rejected',
      admin_note = p_admin_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending subscription request not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_subscription_request(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_subscription_request(uuid, text) TO authenticated;

-- د) قبول بطاقة صنايعي (اعتماد الهوية مجاناً مع إبقاء subscription_ends_at = NULL حتى تفعيل باقة اشتراك مدفوعة)
CREATE OR REPLACE FUNCTION public.approve_technician(
  p_technician_id uuid,
  p_trial_days int DEFAULT 0
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tech public.technicians%ROWTYPE;
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_trial_days < 0 OR p_trial_days > 365 THEN
    RAISE EXCEPTION 'Invalid trial days';
  END IF;

  SELECT * INTO v_tech
  FROM public.technicians
  WHERE id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  -- لو مقبول بالفعل (مثلاً ضغطة مزدوجة سريعة)، نرجّع تاريخ اشتراكه الحالي بدون تكرار
  IF v_tech.verification_status = 'approved' THEN
    RETURN v_tech.subscription_ends_at;
  END IF;

  UPDATE public.technicians
  SET verification_status = 'approved',
      rejection_reason = NULL,
      subscription_ends_at = CASE
        WHEN subscription_ends_at IS NULL AND p_trial_days > 0
        THEN now() + make_interval(days => p_trial_days)
        ELSE subscription_ends_at
      END
  WHERE id = p_technician_id
  RETURNING subscription_ends_at INTO v_new_end;

  RETURN v_new_end;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_technician(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_technician(uuid, integer) TO authenticated;

-- هـ) إضافة صنايعي مباشرة من لوحة الأدمن بدون حساب Auth (Admin-Managed Technician)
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
SET search_path = public, pg_temp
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

REVOKE ALL ON FUNCTION public.admin_create_technician(text, uuid, uuid, text, text, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_technician(text, uuid, uuid, text, text, text, text, integer) TO authenticated;

-- و) دالة خفيفة للتحقق من ملكية حساب الصنايعي الحالي لملف فني محدد
CREATE OR REPLACE FUNCTION public.is_own_technician(p_technician_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_technician_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = p_technician_id AND t.user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_own_technician(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_own_technician(uuid) TO authenticated;

-- ز) [Stage 1 Target: Migration 013] تبديل شارة التوثيق اليدوي (is_verified) إدارياً
CREATE OR REPLACE FUNCTION public.admin_set_technician_verified(
  p_technician_id uuid,
  p_is_verified boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL OR p_is_verified IS NULL THEN
    RAISE EXCEPTION 'Technician ID and verification flag are required';
  END IF;

  UPDATE public.technicians
  SET is_verified = p_is_verified
  WHERE id = p_technician_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_technician_verified(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_technician_verified(uuid, boolean) TO authenticated;

-- ح) [Stage 1 Target: Migration 013] توثيق إرسال تذكير قرب انتهاء الاشتراك
CREATE OR REPLACE FUNCTION public.admin_mark_expiry_reminded(
  p_technician_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_technician_id IS NULL THEN
    RAISE EXCEPTION 'Technician ID is required';
  END IF;

  UPDATE public.technicians
  SET last_expiry_reminder_at = now()
  WHERE id = p_technician_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_expiry_reminded(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mark_expiry_reminded(uuid) TO authenticated;

-- ط) [Migration 020] حذف نهائي لسجل الصنايعي (مسجل ذاتياً أو مضاف إدارياً) مع إرجاع مسارات ملفات Storage للتنظيف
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

-- ي) [Migration 020] إلغاء اشتراك الصنايعي يدوياً وإغلاق أي طلبات تجديد معلقة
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

-- ============================================================
-- 9) جدول رسائل التواصل من الزوار (contact_messages) - Migration 004
-- ============================================================
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text NOT NULL
    CHECK (char_length(trim(sender_name)) BETWEEN 2 AND 100),
  phone text NOT NULL
    CHECK (char_length(trim(phone)) BETWEEN 8 AND 20),
  subject text NOT NULL DEFAULT 'استفسار عام'
    CHECK (char_length(trim(subject)) BETWEEN 2 AND 100),
  message text NOT NULL
    CHECK (char_length(trim(message)) BETWEEN 10 AND 2000),
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'read', 'replied', 'archived')),
  admin_note text NULL
    CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000),
  reviewed_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contact_messages_status_created
  ON public.contact_messages (status, created_at DESC);

CREATE INDEX idx_contact_messages_created
  ON public.contact_messages (created_at DESC);

CREATE INDEX idx_contact_messages_reviewed_by
  ON public.contact_messages (reviewed_by)
  WHERE reviewed_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contact_messages_phone_created
  ON public.contact_messages (phone, created_at DESC);

CREATE OR REPLACE FUNCTION public.enforce_contact_message_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_recent_count integer;
BEGIN
  IF NEW.phone IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('contact_rate:' || NEW.phone));
  END IF;

  SELECT COUNT(*)::integer
  INTO v_recent_count
  FROM public.contact_messages
  WHERE phone = NEW.phone
    AND created_at >= now() - interval '10 minutes';

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'Rate limit exceeded for contact messages'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_contact_message_rate_limit() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_contact_messages_rate_limit
  BEFORE INSERT ON public.contact_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_contact_message_rate_limit();

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.contact_messages FROM PUBLIC;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;

CREATE POLICY "Anyone can submit a new contact message"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND admin_note IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

CREATE POLICY "Admins read all contact messages"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins update contact messages"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete contact messages"
  ON public.contact_messages FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 9-ب) جدول طلبات توفير الفنيين عبر المنصة (service_requests) - Migration 016
-- ============================================================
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

CREATE INDEX IF NOT EXISTS idx_service_requests_status_created
  ON public.service_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_area_id
  ON public.service_requests (area_id);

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

-- ============================================================
-- 10) جدول ملفات العملاء المسجلين (client_profiles) - Migration 005 & 008
-- ============================================================
CREATE TABLE public.client_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL
    CHECK (char_length(trim(full_name)) BETWEEN 2 AND 80),
  email text NOT NULL
    CHECK (char_length(trim(email)) BETWEEN 5 AND 255),
  phone text NULL
    CHECK (phone IS NULL OR phone ~ '^01[0125][0-9]{8}$'),
  auth_provider text NOT NULL DEFAULT 'email'
    CHECK (auth_provider IN ('email', 'google')),
  is_banned boolean NOT NULL DEFAULT false,
  banned_reason text NULL
    CHECK (banned_reason IS NULL OR char_length(banned_reason) <= 500),
  banned_at timestamptz NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_client_profiles_status
  ON public.client_profiles (is_banned, is_deleted, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_client_profiles_created_user_id
  ON public.client_profiles (created_at DESC, user_id DESC);

CREATE TRIGGER trg_client_profiles_updated_at
  BEFORE UPDATE ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.protect_client_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.auth_provider IS DISTINCT FROM OLD.auth_provider
     OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
     OR NEW.banned_reason IS DISTINCT FROM OLD.banned_reason
     OR NEW.banned_at IS DISTINCT FROM OLD.banned_at
     OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    RAISE EXCEPTION 'Not authorized to modify moderation, identity, or ownership fields';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_client_profile_fields() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_protect_client_profile_fields
  BEFORE UPDATE ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_client_profile_fields();

ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.client_profiles FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_profiles TO authenticated;

CREATE POLICY "Client reads own profile or Admin reads all"
  ON public.client_profiles FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());

CREATE POLICY "Client updates own profile or Admin updates all"
  ON public.client_profiles FOR UPDATE
  TO authenticated
  USING (
    (user_id = (select auth.uid()) AND is_banned = false AND is_deleted = false)
    OR public.is_admin()
  )
  WITH CHECK (
    (user_id = (select auth.uid()) AND is_banned = false AND is_deleted = false)
    OR public.is_admin()
  );

CREATE POLICY "Admins delete client profile"
  ON public.client_profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================
-- 11) دوال العزل الثلاثي للأدوار وتوثيق البريد وسياسات الإنشاء - Migrations 006 & 007
-- (يُشترط تعريفها بعد إنشاء admin_users و technicians و client_profiles)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_my_account_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    WHEN EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid()) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid()) THEN 'technician'
    WHEN EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid()) THEN 'client'
    ELSE NULL
  END;
$$;

REVOKE ALL ON FUNCTION public.get_my_account_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_client_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_client_exclusive_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_client_exclusive_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_technician_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_technician_exclusive_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_technician_exclusive_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_email_verified()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = auth, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
  );
$$;

REVOKE ALL ON FUNCTION public.is_email_verified() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_email_verified() TO authenticated;

-- (Migration 010 + Stage 1 Target Migration 013: التحقق من البريد ومنع تزوير التقييمات والرفض و is_verified و last_expiry_reminder_at)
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

CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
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

-- حارس ذري عابر للجداول لضمان 1 Account = 1 Role (Migration 010)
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

CREATE TRIGGER trg_admin_users_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();

CREATE TRIGGER trg_technicians_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();

CREATE TRIGGER trg_client_profiles_single_role
  BEFORE INSERT OR UPDATE OF user_id ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_account_role();

-- ============================================================
-- 12) جدول تقييمات الصنايعية (technician_reviews) و View التقييمات العام و RPC التطهير
-- ============================================================
CREATE TABLE public.technician_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.client_profiles(user_id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NULL
    CHECK (comment IS NULL OR char_length(trim(comment)) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'hidden')),
  hidden_reason text NULL
    CHECK (hidden_reason IS NULL OR char_length(hidden_reason) <= 500),
  admin_note text NULL
    CHECK (admin_note IS NULL OR char_length(admin_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_technician_reviews_tech_user UNIQUE (technician_id, user_id)
);

CREATE INDEX idx_technician_reviews_tech_status
  ON public.technician_reviews (technician_id, status, created_at DESC);

CREATE INDEX idx_technician_reviews_user_created
  ON public.technician_reviews (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_technician_reviews_created_id
  ON public.technician_reviews (created_at DESC, id DESC);

CREATE TRIGGER trg_technician_reviews_updated_at
  BEFORE UPDATE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.protect_technician_review_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF OLD.status = 'hidden' THEN
    RAISE EXCEPTION 'Hidden reviews cannot be modified by author';
  END IF;

  IF NEW.technician_id IS DISTINCT FROM OLD.technician_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.hidden_reason IS DISTINCT FROM OLD.hidden_reason
     OR NEW.admin_note IS DISTINCT FROM OLD.admin_note THEN
    RAISE EXCEPTION 'Not authorized to modify review moderation fields';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_technician_review_fields() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_protect_technician_review_fields
  BEFORE UPDATE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_technician_review_fields();

ALTER TABLE public.technician_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.technician_reviews FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.technician_reviews TO authenticated;

CREATE POLICY "Client reads own reviews or Admin reads all"
  ON public.technician_reviews FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());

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

CREATE POLICY "Client updates own published review or Admin updates all"
  ON public.technician_reviews FOR UPDATE
  TO authenticated
  USING (
    (
      user_id = (select auth.uid())
      AND status = 'published'
      AND (select public.has_client_exclusive_role())
      AND EXISTS (
        SELECT 1 FROM public.client_profiles cp
        WHERE cp.user_id = (select auth.uid())
          AND cp.is_banned = false
          AND cp.is_deleted = false
      )
    )
    OR public.is_admin()
  )
  WITH CHECK (
    (
      user_id = (select auth.uid())
      AND status = 'published'
      AND (select public.has_client_exclusive_role())
    )
    OR public.is_admin()
  );

CREATE POLICY "Client deletes own review or Admin deletes all"
  ON public.technician_reviews FOR DELETE
  TO authenticated
  USING (
    (
      user_id = (select auth.uid())
      AND status = 'published'
      AND (select public.has_client_exclusive_role())
      AND EXISTS (
        SELECT 1 FROM public.client_profiles cp
        WHERE cp.user_id = (select auth.uid())
          AND cp.is_banned = false
          AND cp.is_deleted = false
      )
    )
    OR (select public.is_admin())
  );

CREATE OR REPLACE FUNCTION public.recalculate_technician_rating(p_technician_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_avg numeric(3,2);
  v_count int;
BEGIN
  IF p_technician_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0)::numeric(3,2),
    COUNT(*)::int
  INTO v_avg, v_count
  FROM public.technician_reviews r
  JOIN public.client_profiles cp ON cp.user_id = r.user_id
  WHERE r.technician_id = p_technician_id
    AND r.status = 'published'
    AND cp.is_banned = false
    AND cp.is_deleted = false;

  PERFORM set_config('app.allow_rating_sync', 'on', true);

  BEGIN
    UPDATE public.technicians
    SET avg_rating = v_avg,
        reviews_count = v_count
    WHERE id = p_technician_id;
  EXCEPTION
    WHEN OTHERS THEN
      PERFORM set_config('app.allow_rating_sync', 'off', true);
      RAISE;
  END;

  PERFORM set_config('app.allow_rating_sync', 'off', true);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_technician_rating(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_sync_rating_from_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_technician_rating(OLD.technician_id);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.technician_id IS DISTINCT FROM OLD.technician_id THEN
    PERFORM public.recalculate_technician_rating(OLD.technician_id);
  END IF;

  PERFORM public.recalculate_technician_rating(NEW.technician_id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_sync_rating_from_review() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_technician_reviews_sync_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_rating_from_review();

CREATE OR REPLACE FUNCTION public.trg_sync_rating_from_client_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tech_id uuid;
BEGIN
  IF NEW.is_banned IS NOT DISTINCT FROM OLD.is_banned
     AND NEW.is_deleted IS NOT DISTINCT FROM OLD.is_deleted THEN
    RETURN NEW;
  END IF;

  FOR v_tech_id IN
    SELECT DISTINCT technician_id
    FROM public.technician_reviews
    WHERE user_id = NEW.user_id
  LOOP
    PERFORM public.recalculate_technician_rating(v_tech_id);
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_sync_rating_from_client_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_client_profiles_sync_rating
  AFTER UPDATE OF is_banned, is_deleted ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_rating_from_client_status();

CREATE OR REPLACE VIEW public.public_technician_reviews AS
SELECT
  r.id,
  r.technician_id,
  r.rating,
  r.comment,
  r.created_at,
  r.updated_at,
  cp.full_name AS reviewer_name
FROM public.technician_reviews r
JOIN public.client_profiles cp ON cp.user_id = r.user_id
WHERE r.status = 'published'
  AND cp.is_banned = false
  AND cp.is_deleted = false;

GRANT SELECT ON public.public_technician_reviews TO anon, authenticated;

-- دالة تجميع توزيع التقييمات (1-5 نجوم) لصنايعي محدد
CREATE OR REPLACE FUNCTION public.get_technician_rating_breakdown(p_technician_id uuid)
RETURNS TABLE (rating smallint, review_count integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT
    ptr.rating,
    COUNT(*)::integer AS review_count
  FROM public.public_technician_reviews ptr
  WHERE ptr.technician_id = p_technician_id
  GROUP BY ptr.rating
  ORDER BY ptr.rating DESC;
$$;

REVOKE ALL ON FUNCTION public.get_technician_rating_breakdown(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_technician_rating_breakdown(uuid) TO anon, authenticated;

-- دالة RPC ذرية لتطهير حساب العميل وحذف تقييماته إدارياً
DROP FUNCTION IF EXISTS public.admin_soft_purge_client(uuid);

CREATE FUNCTION public.admin_soft_purge_client(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_deleted_at timestamptz;
  v_banned_reason text;
  v_banned_at timestamptz;
  v_affected_reviews jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_user_id IS NULL
     OR EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id)
     OR EXISTS (SELECT 1 FROM public.technicians WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Invalid target account';
  END IF;

  UPDATE public.client_profiles
  SET is_deleted = true,
      deleted_at = now(),
      is_banned = true,
      banned_reason = COALESCE(NULLIF(banned_reason, ''), 'تم حذف الحساب وتطهير بياناته إدارياً'),
      banned_at = COALESCE(banned_at, now()),
      phone = NULL,
      full_name = 'مستخدم محذوف'
  WHERE user_id = p_user_id
    AND is_deleted = false
  RETURNING deleted_at, banned_reason, banned_at
  INTO v_deleted_at, v_banned_reason, v_banned_at;

  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1
      FROM public.client_profiles
      WHERE user_id = p_user_id
        AND is_deleted = true
    ) THEN
      RAISE EXCEPTION 'Client profile already purged';
    ELSE
      RAISE EXCEPTION 'Client profile not found';
    END IF;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'technician_id', r.technician_id,
        'category_slug', c.slug
      )
    ),
    '[]'::jsonb
  )
  INTO v_affected_reviews
  FROM public.technician_reviews r
  LEFT JOIN public.technicians t ON t.id = r.technician_id
  LEFT JOIN public.categories c ON c.id = t.category_id
  WHERE r.user_id = p_user_id
    AND r.status = 'published';

  DELETE FROM public.technician_reviews
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'deleted_at', v_deleted_at,
    'banned_reason', v_banned_reason,
    'banned_at', v_banned_at,
    'affected_reviews', v_affected_reviews
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_soft_purge_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_soft_purge_client(uuid) TO authenticated;

-- دالة RPC مجمعة لحساب عدد تقييمات قائمة من العملاء في لوحة الأدمن
CREATE OR REPLACE FUNCTION public.admin_count_user_reviews(
  p_user_ids uuid[]
)
RETURNS TABLE (
  user_id uuid,
  reviews_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_user_ids IS NULL OR cardinality(p_user_ids) = 0 THEN
    RETURN;
  END IF;

  IF cardinality(p_user_ids) > 100 THEN
    RAISE EXCEPTION 'Too many user IDs requested (max 100)';
  END IF;

  RETURN QUERY
  SELECT r.user_id, COUNT(*)::bigint AS reviews_count
  FROM public.technician_reviews r
  WHERE r.user_id = ANY(p_user_ids)
  GROUP BY r.user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_count_user_reviews(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_count_user_reviews(uuid[]) TO authenticated;

-- دالة RPC مقسمة لصفحات لعرض وتصفية التقييمات عبر الجداول في لوحة الأدمن
CREATE OR REPLACE FUNCTION public.admin_list_reviews(
  p_status text DEFAULT NULL,
  p_rating integer DEFAULT NULL,
  p_q text DEFAULT NULL,
  p_limit integer DEFAULT 15,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  technician_id uuid,
  technician_name text,
  category_slug text,
  user_id uuid,
  reviewer_name text,
  reviewer_email text,
  reviewer_is_banned boolean,
  reviewer_is_deleted boolean,
  rating smallint,
  comment text,
  status text,
  hidden_reason text,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limit integer;
  v_offset integer;
  v_effective_offset bigint;
  v_total bigint;
  v_status text;
  v_rating integer;
  v_q text;
  v_pattern text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_limit := LEAST(GREATEST(COALESCE(p_limit, 15), 1), 100);
  v_offset := GREATEST(COALESCE(p_offset, 0), 0);

  v_status := CASE
    WHEN lower(trim(COALESCE(p_status, ''))) IN ('published', 'hidden')
      THEN lower(trim(p_status))
    ELSE NULL
  END;

  v_rating := CASE
    WHEN p_rating BETWEEN 1 AND 5 THEN p_rating
    ELSE NULL
  END;

  v_q := NULLIF(trim(COALESCE(p_q, '')), '');
  IF v_q IS NOT NULL THEN
    v_pattern := '%' || regexp_replace(v_q, '([%_\\])', '\\\1', 'g') || '%';
  ELSE
    v_pattern := NULL;
  END IF;

  IF v_pattern IS NOT NULL THEN
    SELECT COUNT(*)::bigint
    INTO v_total
    FROM public.technician_reviews r
    LEFT JOIN public.technicians t ON t.id = r.technician_id
    LEFT JOIN public.client_profiles cp ON cp.user_id = r.user_id
    WHERE (v_status IS NULL OR r.status = v_status)
      AND (v_rating IS NULL OR r.rating = v_rating)
      AND (
        COALESCE(r.comment, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(t.full_name, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(cp.full_name, '') ILIKE v_pattern ESCAPE '\'
        OR COALESCE(cp.email, '') ILIKE v_pattern ESCAPE '\'
      );
  ELSE
    SELECT COUNT(*)::bigint
    INTO v_total
    FROM public.technician_reviews r
    WHERE (v_status IS NULL OR r.status = v_status)
      AND (v_rating IS NULL OR r.rating = v_rating);
  END IF;

  IF v_total = 0 THEN
    RETURN;
  END IF;

  IF v_offset >= v_total THEN
    v_effective_offset := ((v_total - 1) / v_limit) * v_limit;
  ELSE
    v_effective_offset := v_offset;
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.technician_id,
    t.full_name AS technician_name,
    c.slug AS category_slug,
    r.user_id,
    cp.full_name AS reviewer_name,
    cp.email AS reviewer_email,
    cp.is_banned AS reviewer_is_banned,
    cp.is_deleted AS reviewer_is_deleted,
    r.rating,
    r.comment,
    r.status,
    r.hidden_reason,
    r.admin_note,
    r.created_at,
    r.updated_at,
    v_total AS total_count
  FROM public.technician_reviews r
  LEFT JOIN public.technicians t ON t.id = r.technician_id
  LEFT JOIN public.categories c ON c.id = t.category_id
  LEFT JOIN public.client_profiles cp ON cp.user_id = r.user_id
  WHERE (v_status IS NULL OR r.status = v_status)
    AND (v_rating IS NULL OR r.rating = v_rating)
    AND (
      v_pattern IS NULL
      OR COALESCE(r.comment, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(t.full_name, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(cp.full_name, '') ILIKE v_pattern ESCAPE '\'
      OR COALESCE(cp.email, '') ILIKE v_pattern ESCAPE '\'
    )
  ORDER BY r.created_at DESC, r.id DESC
  LIMIT v_limit OFFSET v_effective_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_reviews(text, integer, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_reviews(text, integer, text, integer, integer) TO authenticated;

-- ============================================================
-- 13) إحصائيات التفاعل اليومية ومفتاح التتبع الخاص (technician_daily_stats & TRACKING_SECRET)
-- [Stage 1 Target: Migration 013 + Migration 015]
-- ============================================================
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.app_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.app_secrets FROM PUBLIC, anon, authenticated;
-- يتم حقن مفتاح 'TRACKING_SECRET' في private.app_secrets عبر SQL Editor ليتطابق مع متغير البيئة TRACKING_SECRET في client-app.

CREATE TABLE public.technician_daily_stats (
  technician_id uuid NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  stat_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Africa/Cairo')::date,
  views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  call_clicks integer NOT NULL DEFAULT 0 CHECK (call_clicks >= 0),
  whatsapp_clicks integer NOT NULL DEFAULT 0 CHECK (whatsapp_clicks >= 0),
  last_view_at timestamptz NULL,
  last_call_at timestamptz NULL,
  last_whatsapp_at timestamptz NULL,
  PRIMARY KEY (technician_id, stat_date)
);

CREATE INDEX idx_technician_daily_stats_date
  ON public.technician_daily_stats (stat_date DESC, technician_id);

ALTER TABLE public.technician_daily_stats ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.technician_daily_stats FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.technician_daily_stats TO authenticated;

CREATE POLICY "Technician reads own stats or Admin reads all"
  ON public.technician_daily_stats FOR SELECT
  TO authenticated
  USING (public.is_own_technician(technician_id) OR (select public.is_admin()));

-- تسجيل حدث تفاعل واحد بتوقيت القاهرة بعد التحقق من TRACKING_SECRET وظهور الصنايعي في public_technicians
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

-- دالة تجميع إحصائيات التفاعل لـ 30 يوماً في النظرة العامة للأدمن (لتجاوز حد PostgREST 1000 صف)
CREATE OR REPLACE FUNCTION public.admin_get_overview_engagement()
RETURNS TABLE (
  total_views_30d bigint,
  total_contact_clicks_30d bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since date;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_since := ((now() AT TIME ZONE 'Africa/Cairo')::date - 29);

  RETURN QUERY
  SELECT
    COALESCE(SUM(s.views_count), 0)::bigint AS total_views_30d,
    COALESCE(SUM(s.call_clicks + s.whatsapp_clicks), 0)::bigint AS total_contact_clicks_30d
  FROM public.technician_daily_stats s
  WHERE s.stat_date >= v_since;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_overview_engagement() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_overview_engagement() TO authenticated;

-- دالة تجميع إحصائيات التفاعل لكل صنايعي (30 يوماً وكل الوقت) في لوحة الأدمن
CREATE OR REPLACE FUNCTION public.admin_list_technician_stats()
RETURNS TABLE (
  technician_id uuid,
  views_30d bigint,
  contact_clicks_30d bigint,
  total_views bigint,
  total_contact_clicks bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_since date;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  v_since := ((now() AT TIME ZONE 'Africa/Cairo')::date - 29);

  RETURN QUERY
  SELECT
    s.technician_id,
    COALESCE(SUM(CASE WHEN s.stat_date >= v_since THEN s.views_count ELSE 0 END), 0)::bigint AS views_30d,
    COALESCE(SUM(CASE WHEN s.stat_date >= v_since THEN (s.call_clicks + s.whatsapp_clicks) ELSE 0 END), 0)::bigint AS contact_clicks_30d,
    COALESCE(SUM(s.views_count), 0)::bigint AS total_views,
    COALESCE(SUM(s.call_clicks + s.whatsapp_clicks), 0)::bigint AS total_contact_clicks
  FROM public.technician_daily_stats s
  GROUP BY s.technician_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_technician_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_technician_stats() TO authenticated;

-- ============================================================
-- 14) إعدادات مخازن الصور (Storage Buckets & Policies)
-- مسار الملفات داخل كل مخزن يجب أن يبدأ بمعرف المستخدم: {user_id}/filename.jpg
-- [Stage 1 Target: Migration 013] تحديث حدود الأحجام (500KB لـ avatars/id-cards و 750KB لـ receipts) وإضافة سياسات DELETE مقيدة
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',  'avatars',  true,  512000, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('id-cards', 'id-cards', false, 512000, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 768000, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- سياسات avatars (عام للقراءة، والرفع/التعديل/الحذف للصنايعي الحصري أو الأدمن فقط — Migration 010)
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "User uploads own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

CREATE POLICY "User updates own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

CREATE POLICY "User deletes own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

CREATE POLICY "Admins upload avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (select public.is_admin())
  );

CREATE POLICY "Admins update avatars"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (select public.is_admin())
  );

CREATE POLICY "Admins delete avatars"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (select public.is_admin())
  );

-- سياسات id-cards (خاص تماماً: يراه الأدمن أو صاحبه عبر Signed URL، ويُقفل التعديل بعد القبول، والحذف للملفات غير المرتبطة فقط)
CREATE POLICY "Owner or Admin reads id-cards"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR (select public.is_admin())
    )
  );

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

-- [Stage 1 Target: Migration 013] السماح بحذف ملفات id-cards غير المرتبطة حالياً بـ id_card_path (تنظيف الإدراج الفاشل أو الملف المرفوض القديم)
CREATE POLICY "Owner or Admin deletes unreferenced id-card"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (
      (select public.is_admin())
      OR (
        (storage.foldername(name))[1] = (select auth.uid())::text
        AND (select public.has_technician_exclusive_role())
        AND NOT EXISTS (
          SELECT 1 FROM public.technicians t
          WHERE t.user_id = (select auth.uid())
            AND t.id_card_path = name
        )
      )
    )
  );

-- سياسات receipts (خاص تماماً: يراه الأدمن أو صاحبه، والرفع للصنايعي الحصري أو الأدمن، والحذف للملفات غير المرتبطة بطلب اشتراك فقط)
CREATE POLICY "Owner or Admin reads receipts"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR (select public.is_admin())
    )
  );

CREATE POLICY "User uploads own receipt"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND ((select public.has_technician_exclusive_role()) OR (select public.is_admin()))
  );

-- [Stage 1 Target: Migration 013] السماح بحذف ملفات receipts غير المرتبطة بأي سجل في subscription_requests (لتراجع الفشل قبل الحفظ)
CREATE POLICY "Owner or Admin deletes unreferenced receipt"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (
      (select public.is_admin())
      OR (
        (storage.foldername(name))[1] = (select auth.uid())::text
        AND (select public.has_technician_exclusive_role())
        AND NOT EXISTS (
          SELECT 1 FROM public.subscription_requests sr
          WHERE sr.receipt_path = name
        )
      )
    )
  );

-- ============================================================
-- 17) حماية تعطيل آخر باقة نشطة وجدول إعدادات المنصة (Migration 020)
-- ============================================================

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

CREATE TRIGGER trg_guard_subscription_plan_update
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_subscription_plan_update();

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  group_name text NOT NULL CHECK (group_name IN ('contact', 'payment', 'subscriptions', 'general')),
  label_ar text NOT NULL,
  description_ar text,
  value_type text NOT NULL CHECK (value_type IN ('string', 'number', 'boolean', 'phone', 'phone_list')),
  is_public boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.app_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE (value, updated_at, updated_by) ON public.app_settings TO authenticated;

CREATE POLICY "Admins manage app settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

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
  ('expiring_soon_days', '5'::jsonb, 'subscriptions', 'أيام التنبيه قبل انتهاء الاشتراك', 'عدد الأيام قبل انتهاء الباقة لظهور تنبيه قرب الانتهاء', 'number', true, 5),
  ('technician_contact_override_enabled', 'false'::jsonb, 'contact', 'تحويل اتصالات الفنيين لأرقام الإدارة', 'عند التفعيل يتم استبدال أرقام الفنيين في الدليل العام بتوزيع عشوائي من الأرقام المضافة أدناه (باستثناء الفنيين المفعّل لهم الاستقبال المباشر)', 'boolean', false, 6),
  ('technician_contact_override_numbers', '[]'::jsonb, 'contact', 'أرقام الإدارة البديلة للتواصل', 'قائمة مرنة من أرقام الموبايل المصرية (رقم أو أكثر) تتوزع تلقائياً على الفنيين عند تفعيل الميزة', 'phone_list', false, 7)
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- 18) متابعة الحسابات غير المكتملة في auth.users وتأكيد البريد يدوياً (Migration 021)
-- ============================================================

-- 1. Server-side portal intent stamping (called from /auth/callback & /auth/confirm)
CREATE OR REPLACE FUNCTION public.stamp_portal_intent(p_portal text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current_intent text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  IF p_portal NOT IN ('technician', 'client') THEN
    RETURN false;
  END IF;

  -- Only stamp if user has not yet committed to any role table
  IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_uid)
     OR EXISTS (SELECT 1 FROM public.technicians WHERE user_id = v_uid)
     OR EXISTS (SELECT 1 FROM public.client_profiles WHERE user_id = v_uid) THEN
    RETURN false;
  END IF;

  SELECT NULLIF(trim(coalesce(u.raw_app_meta_data ->> 'portal_intent', '')), '')
  INTO v_current_intent
  FROM auth.users u
  WHERE u.id = v_uid;

  IF v_current_intent IS NOT NULL THEN
    RETURN false;
  END IF;

  UPDATE auth.users
  SET
    raw_app_meta_data = jsonb_set(
      coalesce(raw_app_meta_data, '{}'::jsonb),
      '{portal_intent}',
      to_jsonb(p_portal),
      true
    ),
    updated_at = now()
  WHERE id = v_uid;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.stamp_portal_intent(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.stamp_portal_intent(text) TO authenticated;

-- 2. Admin read-only listing of orphan/pending auth.users accounts
CREATE OR REPLACE FUNCTION public.admin_list_pending_auth_accounts(
  p_type text DEFAULT 'all',
  p_status text DEFAULT 'all',
  p_search text DEFAULT NULL,
  p_limit int DEFAULT 25,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  auth_provider text,
  portal_intent text,
  email_confirmed boolean,
  email_confirmed_at timestamptz,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  total_count bigint,
  unconfirmed_count bigint,
  confirmed_incomplete_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_limit int := LEAST(GREATEST(coalesce(p_limit, 25), 1), 100);
  v_offset int := GREATEST(coalesce(p_offset, 0), 0);
  v_type text := CASE
    WHEN p_type IN ('technician', 'client', 'unknown') THEN p_type
    ELSE 'all'
  END;
  v_status text := CASE
    WHEN p_status IN ('unconfirmed', 'confirmed_incomplete') THEN p_status
    ELSE 'all'
  END;
  v_escaped_search text := NULLIF(
    trim(regexp_replace(coalesce(p_search, ''), '([\\_%])', '\\\1', 'g')),
    ''
  );
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH base_orphans AS (
    SELECT
      u.id AS user_id,
      coalesce(u.email, '')::text AS email,
      NULLIF(
        trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')),
        ''
      )::text AS full_name,
      CASE
        WHEN u.raw_app_meta_data ->> 'provider' = 'google' THEN 'google'
        ELSE 'email'
      END::text AS auth_provider,
      CASE
        WHEN u.raw_app_meta_data ->> 'portal_intent' IN ('technician', 'client')
          THEN u.raw_app_meta_data ->> 'portal_intent'
        WHEN u.raw_user_meta_data ->> 'account_type' IN ('technician', 'client')
          THEN u.raw_user_meta_data ->> 'account_type'
        ELSE 'unknown'
      END::text AS portal_intent,
      (u.email_confirmed_at IS NOT NULL) AS email_confirmed,
      u.email_confirmed_at,
      u.created_at,
      u.last_sign_in_at
    FROM auth.users u
    WHERE u.deleted_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = u.id)
  ),
  stats AS (
    SELECT
      count(*) FILTER (WHERE NOT b.email_confirmed)::bigint AS unconfirmed_count,
      count(*) FILTER (WHERE b.email_confirmed)::bigint AS confirmed_incomplete_count
    FROM base_orphans b
  ),
  filtered AS (
    SELECT b.*
    FROM base_orphans b
    WHERE (v_type = 'all' OR b.portal_intent = v_type)
      AND (
        v_status = 'all'
        OR (v_status = 'unconfirmed' AND NOT b.email_confirmed)
        OR (v_status = 'confirmed_incomplete' AND b.email_confirmed)
      )
      AND (
        v_escaped_search IS NULL
        OR b.email ILIKE '%' || v_escaped_search || '%' ESCAPE '\'
        OR coalesce(b.full_name, '') ILIKE '%' || v_escaped_search || '%' ESCAPE '\'
      )
  ),
  counted AS (
    SELECT
      f.*,
      count(*) OVER ()::bigint AS total_count
    FROM filtered f
  )
  SELECT
    c.user_id,
    c.email,
    c.full_name,
    c.auth_provider,
    c.portal_intent,
    c.email_confirmed,
    c.email_confirmed_at,
    c.created_at,
    c.last_sign_in_at,
    c.total_count,
    s.unconfirmed_count,
    s.confirmed_incomplete_count
  FROM counted c
  CROSS JOIN stats s
  ORDER BY c.created_at DESC, c.user_id DESC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_pending_auth_accounts(text, text, text, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_pending_auth_accounts(text, text, text, int, int) TO authenticated;

-- 3. Admin manual email confirmation for stuck unconfirmed accounts
CREATE OR REPLACE FUNCTION public.admin_confirm_pending_auth_email(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_confirmed_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden: admin access required' USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_user_id');
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = p_user_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'admin_account_protected');
  END IF;

  UPDATE auth.users
  SET
    email_confirmed_at = now(),
    updated_at = now()
  WHERE id = p_user_id
    AND deleted_at IS NULL
    AND email_confirmed_at IS NULL
  RETURNING email_confirmed_at INTO v_confirmed_at;

  IF v_confirmed_at IS NULL THEN
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id AND deleted_at IS NULL) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'user_not_found');
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'already_confirmed');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'user_id', p_user_id,
    'email_confirmed_at', v_confirmed_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_confirm_pending_auth_email(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_pending_auth_email(uuid) TO authenticated;

-- ============================================================
-- 19) توجيه اتصالات الفنيين لأرقام الإدارة + الاستثناء الفردي (Migration 023)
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
      SELECT s.value INTO v_numbers
      FROM public.app_settings s
      WHERE s.key = 'technician_contact_override_numbers';

      IF v_numbers IS NULL OR jsonb_typeof(v_numbers) <> 'array' OR jsonb_array_length(v_numbers) < 1 THEN
        RAISE EXCEPTION 'At least one valid phone number is required to enable contact override';
      END IF;
    END IF;
  END IF;

  IF NEW.key = 'technician_contact_override_numbers' THEN
    IF NOT public.validate_contact_override_numbers(NEW.value) THEN
      RAISE EXCEPTION 'Invalid contact override numbers list';
    END IF;

    IF jsonb_array_length(NEW.value) < 1 THEN
      SELECT s.value INTO v_enabled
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

CREATE TRIGGER trg_guard_contact_override_settings
  BEFORE INSERT OR UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_contact_override_settings();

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
    UPDATE public.app_settings SET value = p_numbers, updated_by = auth.uid(), updated_at = now()
    WHERE key = 'technician_contact_override_numbers';
    IF NOT FOUND THEN RAISE EXCEPTION 'Setting technician_contact_override_numbers not found'; END IF;

    UPDATE public.app_settings SET value = to_jsonb(p_enabled), updated_by = auth.uid(), updated_at = now()
    WHERE key = 'technician_contact_override_enabled';
    IF NOT FOUND THEN RAISE EXCEPTION 'Setting technician_contact_override_enabled not found'; END IF;
  ELSE
    UPDATE public.app_settings SET value = to_jsonb(p_enabled), updated_by = auth.uid(), updated_at = now()
    WHERE key = 'technician_contact_override_enabled';
    IF NOT FOUND THEN RAISE EXCEPTION 'Setting technician_contact_override_enabled not found'; END IF;

    UPDATE public.app_settings SET value = p_numbers, updated_by = auth.uid(), updated_at = now()
    WHERE key = 'technician_contact_override_numbers';
    IF NOT FOUND THEN RAISE EXCEPTION 'Setting technician_contact_override_numbers not found'; END IF;
  END IF;

  PERFORM set_config('app.allow_contact_override_update', 'off', true);

  RETURN jsonb_build_object('enabled', p_enabled, 'numbers', p_numbers);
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

  SELECT t.category_id, t.area_id, t.verification_status, t.is_active, t.subscription_ends_at
  INTO v_category_id, v_area_id, v_verification_status, v_is_active, v_subscription_ends_at
  FROM public.technicians t
  WHERE t.id = p_technician_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  SELECT c.slug, c.is_active INTO v_cat_slug, v_cat_active FROM public.categories c WHERE c.id = v_category_id;
  SELECT a.is_active INTO v_area_active FROM public.areas a WHERE a.id = v_area_id;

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
