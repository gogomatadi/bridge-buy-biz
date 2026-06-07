-- Create promotions table for sponsored ads
CREATE TABLE public.promotions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id UUID NOT NULL REFERENCES public.supplier_profiles(id) ON DELETE CASCADE,
  promotion_type TEXT NOT NULL CHECK (promotion_type IN ('daily_featured', 'monthly_featured')),
  price_paid NUMERIC NOT NULL,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  banner_image_url TEXT,
  banner_link_url TEXT,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Public can view active promotions" 
ON public.promotions 
FOR SELECT 
USING (is_active = true AND end_date > now());

CREATE POLICY "Suppliers can view their own promotions" 
ON public.promotions 
FOR SELECT 
USING (supplier_id IN (SELECT id FROM supplier_profiles WHERE user_id = auth.uid()));

CREATE POLICY "Suppliers can insert their own promotions" 
ON public.promotions 
FOR INSERT 
WITH CHECK (supplier_id IN (SELECT id FROM supplier_profiles WHERE user_id = auth.uid()));

CREATE POLICY "Suppliers can update their own promotions" 
ON public.promotions 
FOR UPDATE 
USING (supplier_id IN (SELECT id FROM supplier_profiles WHERE user_id = auth.uid()));

-- Create trigger for timestamps
CREATE TRIGGER update_promotions_updated_at
BEFORE UPDATE ON public.promotions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for active promotions lookup
CREATE INDEX idx_promotions_active ON public.promotions(is_active, end_date) WHERE is_active = true;