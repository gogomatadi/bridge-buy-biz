-- Create service_provider_reviews table
CREATE TABLE public.service_provider_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_id UUID NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL,
  reviewer_email TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  provider_response TEXT,
  responded_at TIMESTAMP WITH TIME ZONE,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.service_provider_reviews ENABLE ROW LEVEL SECURITY;

-- Anyone can view reviews
CREATE POLICY "Anyone can view service provider reviews"
  ON public.service_provider_reviews FOR SELECT
  USING (true);

-- Anyone can create reviews
CREATE POLICY "Anyone can create service provider reviews"
  ON public.service_provider_reviews FOR INSERT
  WITH CHECK (true);

-- Providers can respond to reviews
CREATE POLICY "Providers can respond to reviews"
  ON public.service_provider_reviews FOR UPDATE
  USING (
    provider_id IN (
      SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    )
  );