CREATE OR REPLACE FUNCTION public.snapshot_tracking_email_provider()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.tracking_email_provider IS NULL THEN
    SELECT active_provider INTO NEW.tracking_email_provider
    FROM public.tracker_order_settings WHERE id = 'default';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.snapshot_tracking_email_provider() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS pix_orders_tracking_provider_snapshot ON public.pix_orders;
CREATE TRIGGER pix_orders_tracking_provider_snapshot
BEFORE INSERT ON public.pix_orders
FOR EACH ROW EXECUTE FUNCTION public.snapshot_tracking_email_provider();