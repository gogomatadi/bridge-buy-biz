-- Create function to update service provider overall rating
CREATE OR REPLACE FUNCTION public.update_service_provider_rating()
RETURNS TRIGGER AS $$
DECLARE
  avg_rating NUMERIC;
  review_count INTEGER;
BEGIN
  -- Calculate average rating and count for the provider
  SELECT AVG(rating)::NUMERIC(3,2), COUNT(*)
  INTO avg_rating, review_count
  FROM public.service_provider_reviews
  WHERE provider_id = COALESCE(NEW.provider_id, OLD.provider_id);
  
  -- Update the provider profile
  UPDATE public.service_provider_profiles
  SET 
    overall_rating = COALESCE(avg_rating, 0),
    total_jobs = review_count
  WHERE id = COALESCE(NEW.provider_id, OLD.provider_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for service provider reviews
DROP TRIGGER IF EXISTS update_service_provider_rating_trigger ON public.service_provider_reviews;
CREATE TRIGGER update_service_provider_rating_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.service_provider_reviews
FOR EACH ROW
EXECUTE FUNCTION public.update_service_provider_rating();

-- Also create same for supplier reviews
CREATE OR REPLACE FUNCTION public.update_supplier_rating()
RETURNS TRIGGER AS $$
DECLARE
  avg_rating NUMERIC;
  review_count INTEGER;
BEGIN
  SELECT AVG(rating)::NUMERIC(3,2), COUNT(*)
  INTO avg_rating, review_count
  FROM public.supplier_reviews
  WHERE supplier_id = COALESCE(NEW.supplier_id, OLD.supplier_id);
  
  UPDATE public.supplier_profiles
  SET 
    overall_rating = COALESCE(avg_rating, 0),
    total_orders = review_count
  WHERE id = COALESCE(NEW.supplier_id, OLD.supplier_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS update_supplier_rating_trigger ON public.supplier_reviews;
CREATE TRIGGER update_supplier_rating_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.supplier_reviews
FOR EACH ROW
EXECUTE FUNCTION public.update_supplier_rating();

-- Fix the current incorrect rating
UPDATE public.service_provider_profiles 
SET overall_rating = 3, total_jobs = 1
WHERE id = 'cf7357b1-4506-49d2-a1f7-10ffc8eb9699';