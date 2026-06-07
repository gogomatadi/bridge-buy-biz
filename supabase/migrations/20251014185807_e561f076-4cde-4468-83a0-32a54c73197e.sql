-- Update the RLS policy to require authentication for viewing supplier profiles
DROP POLICY IF EXISTS "Everyone can view verified supplier profiles" ON public.supplier_profiles;

CREATE POLICY "Authenticated users can view verified supplier profiles" 
ON public.supplier_profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL AND verification_status = 'verified');