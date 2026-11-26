-- ============================================================
-- Migration: 014_activate_multi_tier_plans.sql
-- Project: دليل الصنايعية (Post-Stage 4 Activation)
-- Scope:
--   Activate multi-tier subscription plans ('3m', '6m', '1y')
--   in public.subscription_plans after Stage 4 (admin-app) deploy.
-- ============================================================

UPDATE public.subscription_plans
SET is_active = true
WHERE code IN ('3m', '6m', '1y')
  AND is_active = false;
