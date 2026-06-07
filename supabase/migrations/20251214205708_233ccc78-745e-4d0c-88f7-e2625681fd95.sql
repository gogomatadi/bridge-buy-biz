-- Create messages table for threaded conversations
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  sender_user_id UUID,
  provider_id UUID NOT NULL,
  provider_type provider_type NOT NULL,
  message TEXT NOT NULL,
  is_from_provider BOOLEAN NOT NULL DEFAULT false,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create conversations table to track unique sender-provider pairs
CREATE TABLE public.conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_email TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_user_id UUID,
  provider_id UUID NOT NULL,
  provider_type provider_type NOT NULL,
  last_message_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(sender_email, provider_id, provider_type)
);

-- Create user_interactions table to track all interactions for review eligibility
CREATE TABLE public.user_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_email TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_id UUID,
  provider_id UUID NOT NULL,
  provider_type provider_type NOT NULL,
  interaction_type TEXT NOT NULL CHECK (interaction_type IN ('booking', 'quote_request', 'message')),
  interaction_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  booking_id UUID,
  quote_request_id UUID,
  conversation_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interactions ENABLE ROW LEVEL SECURITY;

-- Messages policies
CREATE POLICY "Providers can view messages for their profiles"
  ON public.messages FOR SELECT
  USING (
    (provider_type = 'supplier' AND provider_id IN (
      SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    ))
    OR
    (provider_type = 'service_provider' AND provider_id IN (
      SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    ))
  );

CREATE POLICY "Anyone can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Providers can update message read status"
  ON public.messages FOR UPDATE
  USING (
    (provider_type = 'supplier' AND provider_id IN (
      SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    ))
    OR
    (provider_type = 'service_provider' AND provider_id IN (
      SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    ))
  );

-- Conversations policies
CREATE POLICY "Providers can view their conversations"
  ON public.conversations FOR SELECT
  USING (
    (provider_type = 'supplier' AND provider_id IN (
      SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    ))
    OR
    (provider_type = 'service_provider' AND provider_id IN (
      SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    ))
  );

CREATE POLICY "Anyone can create conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update conversations"
  ON public.conversations FOR UPDATE
  USING (true);

-- User interactions policies
CREATE POLICY "Anyone can view interactions by email"
  ON public.user_interactions FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create interactions"
  ON public.user_interactions FOR INSERT
  WITH CHECK (true);

-- Add supplier_response capability to reviews (already exists, just ensure provider responses work)
-- Update the RLS policy to allow premium suppliers to respond
DROP POLICY IF EXISTS "Premium suppliers can respond to reviews" ON public.supplier_reviews;
CREATE POLICY "Suppliers can respond to reviews" 
  ON public.supplier_reviews FOR UPDATE
  USING (
    supplier_id IN (
      SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    )
  );