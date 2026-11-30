-- ============================================================
-- Migration: 017_public_subscription_plans.sql
-- Project: دليل الصنايعية (Technician Portal Public Landing)
-- Scope:
--   1) Create public read-only view public.public_subscription_plans
--      exposing active plan metadata without exposing the base table to anon
--   2) Grant SELECT to anon, authenticated while keeping public.subscription_plans locked
-- ============================================================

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
