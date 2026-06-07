-- Update Premium Monthly plan price from R99 to R50
UPDATE public.subscription_plans
SET price_monthly = 50
WHERE name = 'Premium Monthly';

-- Update Premium Annual plan price proportionally (from R1000 to approximately R500, keeping 17% discount)
UPDATE public.subscription_plans
SET price_annual = 500
WHERE name = 'Premium Annual';

-- Update Free plan to allow 3 images instead of 1
UPDATE public.subscription_plans
SET features = jsonb_set(features, '{max_images}', '3')
WHERE name = 'Free' AND price_monthly = 0;

-- Add a check function to enforce subscription limits (can be used in triggers or application logic)
CREATE OR REPLACE FUNCTION public.check_subscription_limits(
  p_user_id uuid,
  p_check_type text,
  p_current_count integer DEFAULT 0
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_features jsonb;
  v_max_allowed integer;
BEGIN
  -- Get the user's current plan features
  SELECT sp.features INTO v_plan_features
  FROM supplier_profiles sup
  LEFT JOIN user_subscriptions us ON us.supplier_id = sup.id AND us.status = 'active'
  LEFT JOIN subscription_plans sp ON sp.id = us.plan_id
  WHERE sup.user_id = p_user_id
  ORDER BY us.created_at DESC
  LIMIT 1;
  
  -- If no active subscription found, use free plan
  IF v_plan_features IS NULL THEN
    SELECT features INTO v_plan_features
    FROM subscription_plans
    WHERE name = 'Free' AND price_monthly = 0;
  END IF;
  
  -- Check the specific limit
  CASE p_check_type
    WHEN 'images' THEN
      v_max_allowed := (v_plan_features->>'max_images')::integer;
    WHEN 'categories' THEN
      v_max_allowed := (v_plan_features->>'max_categories')::integer;
    ELSE
      RETURN false;
  END CASE;
  
  -- Return whether the current count is within limits
  RETURN p_current_count < v_max_allowed;
END;
$$;