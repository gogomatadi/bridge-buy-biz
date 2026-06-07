-- Enable realtime for notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Create function to notify supplier on new quote request
CREATE OR REPLACE FUNCTION public.notify_supplier_on_quote()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supplier_user_id uuid;
BEGIN
  -- Get supplier's user_id
  SELECT user_id INTO v_supplier_user_id
  FROM supplier_profiles
  WHERE id = NEW.supplier_id;

  -- Create notification for supplier
  IF v_supplier_user_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, title, message, type, link)
    VALUES (
      v_supplier_user_id,
      'New Quote Request',
      'You have received a new quote request from ' || NEW.requester_name,
      'quote_request',
      '/supplier-dashboard'
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for quote requests
DROP TRIGGER IF EXISTS on_quote_request_created ON quote_requests;
CREATE TRIGGER on_quote_request_created
  AFTER INSERT ON quote_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_supplier_on_quote();

-- Create function to notify business on quote response
CREATE OR REPLACE FUNCTION public.notify_business_on_quote_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_business_user_id uuid;
BEGIN
  -- Only notify on status changes
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'responded' THEN
    -- Get business user_id
    IF NEW.business_id IS NOT NULL THEN
      SELECT user_id INTO v_business_user_id
      FROM business_profiles
      WHERE id = NEW.business_id;

      -- Create notification for business
      IF v_business_user_id IS NOT NULL THEN
        INSERT INTO notifications (user_id, title, message, type, link)
        VALUES (
          v_business_user_id,
          'Quote Response Received',
          'A supplier has responded to your quote request',
          'quote_response',
          '/business-dashboard'
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for quote updates
DROP TRIGGER IF EXISTS on_quote_request_updated ON quote_requests;
CREATE TRIGGER on_quote_request_updated
  AFTER UPDATE ON quote_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_business_on_quote_update();

-- Create function to notify supplier on new review
CREATE OR REPLACE FUNCTION public.notify_supplier_on_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supplier_user_id uuid;
BEGIN
  -- Get supplier's user_id
  SELECT user_id INTO v_supplier_user_id
  FROM supplier_profiles
  WHERE id = NEW.supplier_id;

  -- Create notification for supplier
  IF v_supplier_user_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, title, message, type, link)
    VALUES (
      v_supplier_user_id,
      'New Review Received',
      NEW.reviewer_name || ' left a ' || NEW.rating || '-star review',
      'review',
      '/supplier-dashboard'
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for reviews
DROP TRIGGER IF EXISTS on_review_created ON supplier_reviews;
CREATE TRIGGER on_review_created
  AFTER INSERT ON supplier_reviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_supplier_on_review();