-- Create service provider profiles table
CREATE TABLE public.service_provider_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  
  -- Company Information
  company_name TEXT NOT NULL,
  company_type TEXT NOT NULL,
  business_registration_number TEXT,
  tax_number TEXT,
  established_year INTEGER,
  number_of_employees INTEGER,
  annual_turnover_range TEXT,
  company_description TEXT,
  
  -- Contact Information
  company_phone TEXT,
  company_email TEXT,
  contact_person_name TEXT,
  contact_person_title TEXT,
  website_url TEXT,
  
  -- Address Information
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state_province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'South Africa',
  latitude NUMERIC,
  longitude NUMERIC,
  
  -- Service Information
  service_categories TEXT[] DEFAULT '{}',
  service_areas TEXT[] DEFAULT '{}',
  service_radius_km INTEGER DEFAULT 50,
  response_time_hours INTEGER DEFAULT 24,
  
  -- Profile Media
  profile_images JSONB DEFAULT '[]',
  
  -- Pricing & Availability
  minimum_service_fee NUMERIC,
  hourly_rate NUMERIC,
  operating_hours JSONB,
  availability_calendar JSONB,
  
  -- Verification & Status
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verification_documents JSONB,
  is_verified BOOLEAN DEFAULT false,
  is_premium BOOLEAN DEFAULT false,
  
  -- Ratings & Metrics
  overall_rating NUMERIC DEFAULT 0,
  total_jobs INTEGER DEFAULT 0,
  profile_views INTEGER DEFAULT 0,
  profile_clicks INTEGER DEFAULT 0,
  quote_requests INTEGER DEFAULT 0,
  
  -- Preferences
  accepted_payment_methods TEXT[] DEFAULT '{}',
  certifications TEXT[] DEFAULT '{}',
  
  -- Social Media
  whatsapp_number TEXT,
  facebook_url TEXT,
  instagram_url TEXT,
  tiktok_url TEXT,
  twitter_url TEXT,
  linkedin_url TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.service_provider_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for service_provider_profiles
CREATE POLICY "Users can insert their own service provider profile"
ON public.service_provider_profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own service provider profile"
ON public.service_provider_profiles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own service provider profile"
ON public.service_provider_profiles
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Public can view verified service provider profiles"
ON public.service_provider_profiles
FOR SELECT
USING (verification_status = 'verified');

CREATE POLICY "Authenticated users can view verified service provider profiles"
ON public.service_provider_profiles
FOR SELECT
TO authenticated
USING (verification_status = 'verified' AND auth.uid() IS NOT NULL);

-- Create updated_at trigger
CREATE TRIGGER update_service_provider_profiles_updated_at
BEFORE UPDATE ON public.service_provider_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();