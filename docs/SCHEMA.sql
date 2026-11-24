-- ============================================================
-- SCHEMA.sql — دليل الصنايعية (النسخة الأولى MVP)
-- ينطبق على التطبيقات الثلاثة في الـ Monorepo:
--   1) admin-app      (بورت 3001 - لوحة تحكم الإدارة وتدقيق الوثائق والاشتراكات)
--   2) client-app     (بورت 3000 - الدليل العام للعملاء الزوار بدون Auth نهائياً)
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
CREATE POLICY "Technician reads own profile or Admin reads all"
  ON public.technicians FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Technician creates own profile"
  ON public.technicians FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = 'pending'
    AND subscription_ends_at IS NULL
    AND is_active = true
  );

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
  c.short_name AS category_short_name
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

-- 8) دوال الأدمن الجاهزة (RPC Functions) لإدارة الاشتراكات بأمان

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

-- 9) إعدادات مخازن الصور (Storage Buckets & Policies)
-- مسار الملفات داخل كل مخزن يجب أن يبدأ بمعرف المستخدم: {user_id}/filename.jpg

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',  'avatars',  true,  2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('id-cards', 'id-cards', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- سياسات avatars (عام للقراءة، والرفع لصاحب الحساب فقط)
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "User uploads own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "User updates own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "User deletes own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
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

-- سياسات receipts (خاص تماماً: يراه الأدمن أو صاحبه، ولا يُحذف بعد الرفع)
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
  );