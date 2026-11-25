-- ============================================================
-- Migration: 005_client_auth_and_reviews.sql
-- إنشاء جداول ملفات العملاء والتقييمات وتحديث إحصائيات التقييم في public_technicians
-- ============================================================

-- 1) جدول ملفات العملاء المسجلين (client_profiles)
CREATE TABLE IF NOT EXISTS public.client_profiles (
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

COMMENT ON TABLE public.client_profiles IS 'ملفات العملاء المسجلين في الدليل العام لإضافة التقييمات وإدارتهم من لوحة التحكم';

CREATE INDEX IF NOT EXISTS idx_client_profiles_status
  ON public.client_profiles (is_banned, is_deleted, created_at DESC);

DROP TRIGGER IF EXISTS trg_client_profiles_updated_at ON public.client_profiles;
CREATE TRIGGER trg_client_profiles_updated_at
  BEFORE UPDATE ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- تريجر لحماية حقول الحظر والحذف وملكية الحساب من التعديل المباشر عبر REST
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
     OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
     OR NEW.banned_reason IS DISTINCT FROM OLD.banned_reason
     OR NEW.banned_at IS DISTINCT FROM OLD.banned_at
     OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    RAISE EXCEPTION 'Not authorized to modify moderation or ownership fields';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_client_profile_fields ON public.client_profiles;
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

CREATE POLICY "Client creates own profile"
  ON public.client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND is_banned = false
    AND banned_reason IS NULL
    AND banned_at IS NULL
    AND is_deleted = false
    AND deleted_at IS NULL
  );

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

-- 2) جدول تقييمات الصنايعية (technician_reviews)
CREATE TABLE IF NOT EXISTS public.technician_reviews (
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

COMMENT ON TABLE public.technician_reviews IS 'تقييمات العملاء للصنايعية الموثقين (تقييم واحد فريد لكل عميل لكل صنايعي)';

CREATE INDEX IF NOT EXISTS idx_technician_reviews_tech_status
  ON public.technician_reviews (technician_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_technician_reviews_user_created
  ON public.technician_reviews (user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_technician_reviews_updated_at ON public.technician_reviews;
CREATE TRIGGER trg_technician_reviews_updated_at
  BEFORE UPDATE ON public.technician_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- تريجر لمنع العميل من تغيير حالة الإخفاء أو تعديل تقييم مخفي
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

DROP TRIGGER IF EXISTS trg_protect_technician_review_fields ON public.technician_reviews;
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
    (user_id = (select auth.uid()) AND status = 'published')
    OR public.is_admin()
  );

CREATE POLICY "Client deletes own review or Admin deletes all"
  ON public.technician_reviews FOR DELETE
  TO authenticated
  USING (
    (
      user_id = (select auth.uid())
      AND EXISTS (
        SELECT 1 FROM public.client_profiles cp
        WHERE cp.user_id = (select auth.uid())
          AND cp.is_banned = false
          AND cp.is_deleted = false
      )
    )
    OR public.is_admin()
  );

-- 3) إضافة أعمدة متوسط التقييم وعدد المراجعات في جدول الصنايعية وتحديث الحماية
ALTER TABLE public.technicians
  ADD COLUMN IF NOT EXISTS avg_rating numeric(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reviews_count int NOT NULL DEFAULT 0;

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

-- 4) دوال وتريجرات مزامنة متوسط التقييم وعدد المراجعات تلقائياً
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

DROP TRIGGER IF EXISTS trg_technician_reviews_sync_rating ON public.technician_reviews;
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

DROP TRIGGER IF EXISTS trg_client_profiles_sync_rating ON public.client_profiles;
CREATE TRIGGER trg_client_profiles_sync_rating
  AFTER UPDATE OF is_banned, is_deleted ON public.client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_rating_from_client_status();

-- 5) تحديث View الدليل العام public_technicians وإضافة View التقييمات العام public_technician_reviews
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
