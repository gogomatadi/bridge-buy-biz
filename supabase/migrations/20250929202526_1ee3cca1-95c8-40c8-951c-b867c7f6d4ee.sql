-- Create profiles table for basic user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  profile_image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create business_profiles table for business customers
CREATE TABLE public.business_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_type TEXT NOT NULL, -- restaurant, cafe, retail, etc
  business_registration_number TEXT,
  tax_number TEXT,
  website_url TEXT,
  business_description TEXT,
  number_of_employees INTEGER,
  annual_revenue_range TEXT,
  -- Address and location
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state_province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'South Africa',
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  -- Verification status
  verification_status TEXT NOT NULL DEFAULT 'pending', -- pending, verified, rejected
  verification_documents JSONB,
  -- Contact details
  business_phone TEXT,
  business_email TEXT,
  -- Preferences
  preferred_categories TEXT[],
  preferred_payment_methods TEXT[],
  delivery_preferences JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on business_profiles
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;

-- Create supplier_profiles table for suppliers/vendors
CREATE TABLE public.supplier_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  company_type TEXT NOT NULL, -- manufacturer, distributor, wholesaler
  business_registration_number TEXT,
  tax_number TEXT,
  website_url TEXT,
  company_description TEXT,
  established_year INTEGER,
  number_of_employees INTEGER,
  annual_turnover_range TEXT,
  -- Address and location
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state_province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'South Africa',
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  -- Service areas (locations they can deliver to)
  service_radius_km INTEGER DEFAULT 50,
  service_areas TEXT[], -- list of cities/areas they serve
  -- Verification status
  verification_status TEXT NOT NULL DEFAULT 'pending', -- pending, verified, rejected
  verification_documents JSONB,
  -- Contact details
  company_phone TEXT,
  company_email TEXT,
  contact_person_name TEXT,
  contact_person_title TEXT,
  -- Business capabilities
  product_categories TEXT[],
  certifications TEXT[],
  minimum_order_value DECIMAL(10,2),
  accepted_payment_methods TEXT[],
  delivery_options TEXT[],
  lead_time_days INTEGER,
  -- Ratings and metrics
  overall_rating DECIMAL(3,2) DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  response_time_hours INTEGER DEFAULT 24,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on supplier_profiles
ALTER TABLE public.supplier_profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for business_profiles
CREATE POLICY "Users can view their own business profile" 
ON public.business_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own business profile" 
ON public.business_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own business profile" 
ON public.business_profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Verified suppliers can view business profiles" 
ON public.business_profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.supplier_profiles 
    WHERE user_id = auth.uid() 
    AND verification_status = 'verified'
  )
);

-- Create RLS policies for supplier_profiles
CREATE POLICY "Users can view their own supplier profile" 
ON public.supplier_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own supplier profile" 
ON public.supplier_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own supplier profile" 
ON public.supplier_profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Everyone can view verified supplier profiles" 
ON public.supplier_profiles 
FOR SELECT 
USING (verification_status = 'verified');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_business_profiles_updated_at
  BEFORE UPDATE ON public.business_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_supplier_profiles_updated_at
  BEFORE UPDATE ON public.supplier_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to calculate distance between two points
CREATE OR REPLACE FUNCTION public.calculate_distance(
  lat1 DECIMAL, lon1 DECIMAL,
  lat2 DECIMAL, lon2 DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
  earth_radius DECIMAL := 6371; -- Earth's radius in kilometers
  dlat DECIMAL;
  dlon DECIMAL;
  a DECIMAL;
  c DECIMAL;
BEGIN
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2) * sin(dlon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  RETURN earth_radius * c;
END;
$$ LANGUAGE plpgsql;