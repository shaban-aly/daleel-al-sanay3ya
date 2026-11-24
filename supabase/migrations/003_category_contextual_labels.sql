-- ============================================================
-- Migration: 003_category_contextual_labels.sql
-- إضافة مسميات سياقية مرنة للمهن وتحديث الـ View العام public_technicians
-- ============================================================

-- 1) إضافة الأعمدة الثلاثة الاختيارية إلى جدول categories
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS technician_title text NULL,
  ADD COLUMN IF NOT EXISTS plural_title text NULL,
  ADD COLUMN IF NOT EXISTS short_name text NULL;

-- 2) توثيق الأعمدة بتعليقات توضيحية
COMMENT ON COLUMN public.categories.technician_title IS 'لقب الفني المفرد لكروت الفنيين (مثال: سباك، فني تكييف، كهربائي)';
COMMENT ON COLUMN public.categories.plural_title IS 'مسمى الجمع لعناوين القوائم وصفحات التصنيف (مثال: سباكين، فنيي تكييف، كهربائية)';
COMMENT ON COLUMN public.categories.short_name IS 'الاسم المختصر لشارات وفلاتر الموبايل (مثال: سباكة، تكييف، كهرباء)';

-- 3) تحديث الـ View العام public_technicians مع إضافة الأعمدة الجديدة في نهاية قائمة SELECT حصراً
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
