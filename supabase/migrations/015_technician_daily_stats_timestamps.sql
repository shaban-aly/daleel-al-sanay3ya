-- ============================================================
-- Migration: 015_technician_daily_stats_timestamps.sql
-- Project: دليل الصنايعية (technician-app Redesign - Phase A)
-- Scope:
--   1. Add last interaction timestamp columns (last_view_at, last_call_at,
--      last_whatsapp_at) to public.technician_daily_stats (zero visitor PII).
--   2. Update public.track_technician_event() to atomically record the latest
--      interaction timestamp per event type while preserving existing timestamps.
-- ============================================================

ALTER TABLE public.technician_daily_stats
  ADD COLUMN IF NOT EXISTS last_view_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS last_call_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS last_whatsapp_at timestamptz NULL;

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

  IF NOT EXISTS (
    SELECT 1
    FROM public.public_technicians pt
    WHERE pt.id = p_technician_id
  ) THEN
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
