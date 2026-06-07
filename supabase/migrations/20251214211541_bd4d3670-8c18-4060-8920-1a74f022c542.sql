-- Drop all existing policies on conversations table
DROP POLICY IF EXISTS "Anyone can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Anyone can update conversations" ON public.conversations;
DROP POLICY IF EXISTS "Providers can view their conversations" ON public.conversations;

-- Recreate policies with explicit anon and authenticated roles
CREATE POLICY "Anyone can create conversations" 
ON public.conversations 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update conversations" 
ON public.conversations 
FOR UPDATE 
TO anon, authenticated
USING (true);

CREATE POLICY "Providers can view their conversations" 
ON public.conversations 
FOR SELECT 
TO authenticated
USING (
  (provider_type = 'supplier' AND provider_id IN (
    SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
  )) OR
  (provider_type = 'service_provider' AND provider_id IN (
    SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
  ))
);

-- Fix messages table policies
DROP POLICY IF EXISTS "Anyone can send messages" ON public.messages;
DROP POLICY IF EXISTS "Providers can view messages for their profiles" ON public.messages;
DROP POLICY IF EXISTS "Providers can update message read status" ON public.messages;

CREATE POLICY "Anyone can send messages" 
ON public.messages 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Providers can view messages for their profiles" 
ON public.messages 
FOR SELECT 
TO authenticated
USING (
  (provider_type = 'supplier' AND provider_id IN (
    SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
  )) OR
  (provider_type = 'service_provider' AND provider_id IN (
    SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
  ))
);

CREATE POLICY "Providers can update message read status" 
ON public.messages 
FOR UPDATE 
TO authenticated
USING (
  (provider_type = 'supplier' AND provider_id IN (
    SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
  )) OR
  (provider_type = 'service_provider' AND provider_id IN (
    SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
  ))
);

-- Fix user_interactions table policies
DROP POLICY IF EXISTS "Anyone can create interactions" ON public.user_interactions;
DROP POLICY IF EXISTS "Anyone can view interactions by email" ON public.user_interactions;

CREATE POLICY "Anyone can create interactions" 
ON public.user_interactions 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can view interactions by email" 
ON public.user_interactions 
FOR SELECT 
TO anon, authenticated
USING (true);