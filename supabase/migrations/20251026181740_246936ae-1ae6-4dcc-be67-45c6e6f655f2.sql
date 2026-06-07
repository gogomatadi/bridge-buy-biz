-- Create subscription plans table
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price_monthly NUMERIC NOT NULL,
  price_annual NUMERIC NOT NULL,
  features JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create user subscriptions table
CREATE TABLE public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  supplier_id UUID REFERENCES public.supplier_profiles(id) ON DELETE CASCADE NOT NULL,
  plan_id UUID REFERENCES public.subscription_plans(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active, cancelled, expired
  billing_cycle TEXT NOT NULL, -- monthly, annual
  start_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  auto_renew BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(supplier_id)
);

-- Enable RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subscription_plans
CREATE POLICY "Anyone can view active plans"
ON public.subscription_plans
FOR SELECT
USING (is_active = true);

-- RLS Policies for user_subscriptions
CREATE POLICY "Users can view their own subscriptions"
ON public.user_subscriptions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscriptions"
ON public.user_subscriptions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscriptions"
ON public.user_subscriptions
FOR UPDATE
USING (auth.uid() = user_id);

-- Add premium features to supplier_profiles
ALTER TABLE public.supplier_profiles
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS profile_images JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS operating_hours JSONB,
ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
ADD COLUMN IF NOT EXISTS facebook_url TEXT,
ADD COLUMN IF NOT EXISTS instagram_url TEXT,
ADD COLUMN IF NOT EXISTS tiktok_url TEXT,
ADD COLUMN IF NOT EXISTS twitter_url TEXT,
ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS profile_clicks INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS quote_requests INTEGER DEFAULT 0;

-- Create products/services catalog table
CREATE TABLE public.supplier_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.supplier_profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  price NUMERIC,
  price_unit TEXT, -- per kg, per unit, per box, etc.
  images JSONB DEFAULT '[]'::jsonb,
  is_available BOOLEAN DEFAULT true,
  minimum_order_quantity NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on products
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;

-- RLS Policies for products
CREATE POLICY "Anyone can view available products"
ON public.supplier_products
FOR SELECT
USING (is_available = true);

CREATE POLICY "Suppliers can manage their own products"
ON public.supplier_products
FOR ALL
USING (supplier_id IN (
  SELECT id FROM public.supplier_profiles WHERE user_id = auth.uid()
));

-- Create quote requests table
CREATE TABLE public.quote_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.supplier_profiles(id) ON DELETE CASCADE NOT NULL,
  business_id UUID REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT,
  company_name TEXT,
  product_categories TEXT[],
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, responded, closed
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on quote requests
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for quote requests
CREATE POLICY "Suppliers can view their quote requests"
ON public.quote_requests
FOR SELECT
USING (supplier_id IN (
  SELECT id FROM public.supplier_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Businesses can view their quote requests"
ON public.quote_requests
FOR SELECT
USING (business_id IN (
  SELECT id FROM public.business_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Anyone can create quote requests"
ON public.quote_requests
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Suppliers can update their quote requests"
ON public.quote_requests
FOR UPDATE
USING (supplier_id IN (
  SELECT id FROM public.supplier_profiles WHERE user_id = auth.uid()
));

-- Create reviews table
CREATE TABLE public.supplier_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES public.supplier_profiles(id) ON DELETE CASCADE NOT NULL,
  business_id UUID REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL,
  reviewer_email TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  supplier_response TEXT,
  responded_at TIMESTAMP WITH TIME ZONE,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on reviews
ALTER TABLE public.supplier_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reviews
CREATE POLICY "Anyone can view reviews"
ON public.supplier_reviews
FOR SELECT
USING (true);

CREATE POLICY "Businesses can create reviews"
ON public.supplier_reviews
FOR INSERT
WITH CHECK (
  business_id IN (
    SELECT id FROM public.business_profiles WHERE user_id = auth.uid()
  ) OR auth.uid() IS NULL
);

CREATE POLICY "Premium suppliers can respond to reviews"
ON public.supplier_reviews
FOR UPDATE
USING (
  supplier_id IN (
    SELECT id FROM public.supplier_profiles 
    WHERE user_id = auth.uid() AND is_premium = true
  )
);

-- Insert default subscription plans
INSERT INTO public.subscription_plans (name, price_monthly, price_annual, features) VALUES
(
  'Free',
  0,
  0,
  '{"max_categories": 1, "verified_badge": false, "max_images": 1, "description_length": 200, "can_add_promotions": false, "can_respond_to_reviews": false, "analytics_access": false, "priority_support": false}'::jsonb
),
(
  'Premium Monthly',
  99,
  0,
  '{"max_categories": 999, "verified_badge": true, "max_images": 10, "description_length": 1000, "can_add_promotions": true, "can_respond_to_reviews": true, "analytics_access": true, "priority_support": true, "featured_placement": true}'::jsonb
),
(
  'Premium Annual',
  0,
  1000,
  '{"max_categories": 999, "verified_badge": true, "max_images": 10, "description_length": 1000, "can_add_promotions": true, "can_respond_to_reviews": true, "analytics_access": true, "priority_support": true, "featured_placement": true, "discount": "Save R188/year"}'::jsonb
);

-- Triggers for updated_at
CREATE TRIGGER update_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_subscriptions_updated_at
BEFORE UPDATE ON public.user_subscriptions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_supplier_products_updated_at
BEFORE UPDATE ON public.supplier_products
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_quote_requests_updated_at
BEFORE UPDATE ON public.quote_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_supplier_reviews_updated_at
BEFORE UPDATE ON public.supplier_reviews
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();