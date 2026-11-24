-- ============================================================
-- Migration: 004_contact_messages.sql
-- إنشاء جدول رسائل التواصل من الزوار (client-app) وإدارتها في لوحة الأدمن (admin-app)
-- ============================================================

-- 1) إنشاء جدول الرسائل
CREATE TABLE IF NOT EXISTS public.contact_messages (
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

COMMENT ON TABLE public.contact_messages IS 'رسائل التواصل والاستفسارات المرسلة من الزوار في الدليل العام لإدارة المنصة';

-- 2) الفهارس لتسريع الاستعلامات والفرز حسب الحالة والتاريخ
CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created
  ON public.contact_messages (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created
  ON public.contact_messages (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_messages_reviewed_by
  ON public.contact_messages (reviewed_by)
  WHERE reviewed_by IS NOT NULL;

-- 3) تفعيل Row Level Security ومنح الصلاحيات الدقيقة
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.contact_messages FROM PUBLIC;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;

-- 4) سياسات الحماية (RLS)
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
