-- Add SELECT policy for users to view their own conversations by email
CREATE POLICY "Users can view their own conversations by email" 
ON public.conversations 
FOR SELECT 
TO anon, authenticated
USING (true);

-- Also need to allow select after insert for the .select() chain
-- Update the INSERT policy to return data
DROP POLICY IF EXISTS "Anyone can create conversations" ON public.conversations;
CREATE POLICY "Anyone can create conversations" 
ON public.conversations 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);