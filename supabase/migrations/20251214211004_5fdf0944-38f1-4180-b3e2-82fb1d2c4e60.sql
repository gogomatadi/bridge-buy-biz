-- Drop the existing restrictive policies and recreate as permissive
DROP POLICY IF EXISTS "Anyone can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Anyone can update conversations" ON public.conversations;

-- Recreate as PERMISSIVE policies (explicit)
CREATE POLICY "Anyone can create conversations" 
ON public.conversations 
FOR INSERT 
TO public
WITH CHECK (true);

CREATE POLICY "Anyone can update conversations" 
ON public.conversations 
FOR UPDATE 
TO public
USING (true);

-- Also fix messages table policies to be permissive
DROP POLICY IF EXISTS "Anyone can send messages" ON public.messages;

CREATE POLICY "Anyone can send messages" 
ON public.messages 
FOR INSERT 
TO public
WITH CHECK (true);

-- Fix user_interactions table policy
DROP POLICY IF EXISTS "Anyone can create interactions" ON public.user_interactions;

CREATE POLICY "Anyone can create interactions" 
ON public.user_interactions 
FOR INSERT 
TO public
WITH CHECK (true);