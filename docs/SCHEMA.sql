-- ============================================================
-- SCHEMA.sql — دليل الصنايعية (الإصدار الثاني v2)
-- ينطبق على التطبيقات الثلاثة في الـ Monorepo:
--   1) admin-app      (بورت 3001 - لوحة تحكم الإدارة وتدقيق الوثائق والاشتراكات والتقييمات والعملاء)
--   2) client-app     (بورت 3000 - الدليل العام للعملاء مع مصادقة اختيارية للتقييمات وإدارة الحساب)
--   3) technician-app (بورت 3002 - بوابة الصنايعية: تسجيل، إكمال بيانات، وتجديد اشتراك)
-- ============================================================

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
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

CREATE POLICY "Admins can view admin list"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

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

CREATE POLICY "Anyone can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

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
  USING (is_active = true OR public.is_admin());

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
  avg_rating numeric(3,2) NOT NULL DEFAULT 0,
  reviews_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_technicians_directory
  ON public.technicians (category_id, area_id)
  WHERE verification_status = 'approved' AND is_active = true;

CREATE INDEX idx_technicians_status
  ON public.technicians (verification_status, created_at DESC);

ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;

-- تحديث updated_at تلقائياً
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_technicians_updated_at
  BEFORE UPDATE ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- حماية الحقول الحساسة من تعديل الصنايعي + قفل البطاقة بعد القبول
CREATE OR REPLACE FUNCTION public.protect_technician_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  -- منع الصنايعي من تغيير ملكية الحساب أو الاشتراك أو حالة التفعيل
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.subscription_ends_at IS DISTINCT FROM OLD.subscription_ends_at
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Not authorized to modify subscription or account status fields';
  END IF;

  -- منع تغيير صورة البطاقة بعد القبول
  IF OLD.verification_status = 'approved'
     AND NEW.id_card_path IS DISTINCT FROM OLD.id_card_path THEN
    RAISE EXCEPTION 'ID card is locked after approval';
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

CREATE TRIGGER trg_protect_technician_fields
  BEFORE UPDATE ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_technician_fields();

-- سياسات الحماية لجدول الصنايعية (الزائر لا يقرأ هذا الجدول مباشرة)
-- ملاحظة: سياسة INSERT ("Technician creates own profile") تُنشأ في القسم 11 بعد تعريف دوال العزل الثلاثي للأدوار
CREATE POLICY "Technician reads own profile or Admin reads all"
  ON public.technicians FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Technician updates own profile or Admin updates all"
  ON public.technicians FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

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
CREATE OR REPLACE VIEW public.public_technicians AS
SELECT
  t.id,
  t.full_name,
  t.category_id,
  c.name AS category_name,
  t.area_id,
  a.name AS area_name,
  t.phone,
  t.whatsapp,
  t.bio,
  t.avatar_url,
  t.created_at,
  c.technician_title AS category_technician_title,
  c.plural_title AS category_plural_title,
  c.short_name AS category_short_name,
  t.avg_rating,
  t.reviews_count
FROM public.technicians t
JOIN public.categories c ON c.id = t.category_id AND c.is_active = true
JOIN public.areas a ON a.id = t.area_id AND a.is_active = true
WHERE t.verification_status = 'approved'
  AND t.is_active = true
  AND t.subscription_ends_at IS NOT NULL
  AND t.subscription_ends_at > now();

GRANT SELECT ON public.public_technicians TO anon, authenticated;

-- 7) جدول طلبات تجديد الاشتراك (رفع صورة الإيصال)
CREATE TABLE public.subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  technician_id uuid NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receipt_path text NOT NULL, -- مسار الصورة داخل Private Bucket (receipts)
  note text,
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

-- يمنع وجود أكثر من طلب pending واحد لنفس الصنايعي في وقت واحد (حماية DB + UI)
CREATE UNIQUE INDEX idx_one_pending_per_technician
  ON public.subscription_requests (technician_id)
  WHERE status = 'pending';

ALTER TABLE public.subscription_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Technician reads own requests or Admin reads all"
  ON public.subscription_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Technician submits own renewal request"
  ON public.subscription_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = technician_id AND t.user_id = auth.uid()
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
  p_days int DEFAULT 30
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_end timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Admin access required';
  END IF;

  IF p_days <= 0 OR p_days > 365 THEN
    RAISE EXCEPTION 'Invalid duration days';
  END IF;

  UPDATE public.technicians
  SET subscription_ends_at = GREATEST(COALESCE(subscription_ends_at, now()), now())
                             + make_interval(days => p_days)
  WHERE id = p_technician_id
  RETURNING subscription_ends_at INTO v_new_end;

  IF v_new_end IS NULL THEN
    RAISE EXCEPTION 'Technician not found';
  END IF;

  RETURN v_new_end;
END;
$$;

-- ب) قبول طلب إيصال مرفوع وتمديد الاشتراك 30 يوم تلقائياً في خطوة واحدة
CREATE OR REPLACE FUNCTION public.approve_subscription_request(
  p_request_id uuid,
  p_days int DEFAULT 30,
  p_admin_note text DEFAULT NULL
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.subscription_requests%ROWTYPE;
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

  UPDATE public.subscription_requests
  SET status = 'approved',
      admin_note = p_admin_note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  WHERE id = p_request_id;

  v_new_end := public.extend_technician_subscription(v_req.technician_id, p_days);
  RETURN v_new_end;
END;
$$;

-- ج) رفض طلب إيصال مرفوع مع ذكر السبب
CREATE OR REPLACE FUNCTION public.reject_subscription_request(
  p_request_id uuid,
  p_admin_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- د) قبول بطاقة صنايعي مع منحه فترة تجريبية مجانية لأول مرة فقط (ذرياً)
CREATE OR REPLACE FUNCTION public.approve_technician(
  p_technician_id uuid,
  p_trial_days int DEFAULT 30
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- و) دالة خفيفة للتحقق من ملكية حساب الصنايعي الحالي لملف فني محدد
CREATE OR REPLACE FUNCTION public.is_own_technician(p_technician_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_technician_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.technicians t
      WHERE t.id = p_technician_id AND t.user_id = auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_own_technician(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_own_technician(uuid) TO authenticated;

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
  profile_completed boolean NOT NULL DEFAULT false,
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

CREATE TRIGGER trg_client_profiles_updated_at
  BEFORE UPDATE ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.protect_client_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    WHEN EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid()) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid()) THEN 'technician'
    WHEN EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid()) THEN 'client'
    ELSE NULL
  END;
$$;

REVOKE ALL ON FUNCTION public.get_my_account_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_account_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_client_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_client_exclusive_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_client_exclusive_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_technician_exclusive_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.has_technician_exclusive_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_technician_exclusive_role() TO authenticated;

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

CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_technician_exclusive_role())
    AND verification_status = 'pending'
    AND subscription_ends_at IS NULL
    AND is_active = true
  );

CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.is_email_verified())
    AND (select public.has_client_exclusive_role())
    AND is_banned = false
    AND banned_reason IS NULL
    AND banned_at IS NULL
    AND is_deleted = false
    AND deleted_at IS NULL
  );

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

CREATE TRIGGER trg_technician_reviews_updated_at
  BEFORE UPDATE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.protect_technician_review_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
    OR public.is_admin()
  );

CREATE OR REPLACE FUNCTION public.recalculate_technician_rating(p_technician_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  UPDATE public.technicians
  SET avg_rating = v_avg,
      reviews_count = v_count
  WHERE id = p_technician_id;

  PERFORM set_config('app.allow_rating_sync', 'off', true);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_technician_rating(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.trg_sync_rating_from_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

CREATE TRIGGER trg_technician_reviews_sync_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_rating_from_review();

CREATE OR REPLACE FUNCTION public.trg_sync_rating_from_client_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- دالة RPC ذرية لتطهير حساب العميل وحذف تقييماته إدارياً
CREATE OR REPLACE FUNCTION public.admin_soft_purge_client(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
      full_name = 'مستخدم محذوف',
      profile_completed = false
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Client profile not found';
  END IF;

  DELETE FROM public.technician_reviews
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_soft_purge_client(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_soft_purge_client(uuid) TO authenticated;

-- ============================================================
-- 13) إعدادات مخازن الصور (Storage Buckets & Policies)
-- مسار الملفات داخل كل مخزن يجب أن يبدأ بمعرف المستخدم: {user_id}/filename.jpg
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',  'avatars',  true,  2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('id-cards', 'id-cards', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- سياسات avatars (عام للقراءة، والرفع/التعديل/الحذف للصنايعي الحصري أو الأدمن فقط)
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "User uploads own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

CREATE POLICY "User updates own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

CREATE POLICY "User deletes own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );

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

-- سياسات id-cards (خاص تماماً: يراه الأدمن أو صاحبه عبر Signed URL، ويُقفل التعديل بعد القبول)
CREATE POLICY "Owner or Admin reads id-cards"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "Unapproved user uploads id-card"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'id-cards'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (
      SELECT 1 FROM public.technicians
      WHERE user_id = auth.uid() AND verification_status = 'approved'
    )
  );

CREATE POLICY "Unapproved user updates id-card"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'id-cards'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (
      SELECT 1 FROM public.technicians
      WHERE user_id = auth.uid() AND verification_status = 'approved'
    )
  );

-- سياسات receipts (خاص تماماً: يراه الأدمن أو صاحبه، والرفع للصنايعي الحصري أو الأدمن فقط، ولا يُحذف بعد الرفع)
CREATE POLICY "Owner or Admin reads receipts"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE POLICY "User uploads own receipt"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (public.has_technician_exclusive_role() OR public.is_admin())
  );
