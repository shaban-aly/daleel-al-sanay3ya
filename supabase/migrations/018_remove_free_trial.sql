-- ============================================================
-- Migration: 018_remove_free_trial.sql
-- Project: دليل الصنايعية (Remove Automatic 30-Day Free Trial)
-- Scope:
--   1) Redefine public.approve_technician(uuid, integer DEFAULT 0)
--      so ID approval does not grant an automatic 30-day free trial
--      and keeps subscription_ends_at = NULL until paid activation
--   2) Re-apply explicit REVOKE/GRANT execute permissions
-- ============================================================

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
