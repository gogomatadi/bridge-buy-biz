-- Allow public (unauthenticated) read access to verified supplier profiles
-- Add a permissive SELECT policy for verified suppliers
CREATE POLICY "Public can view verified supplier profiles"
ON public.supplier_profiles
FOR SELECT
USING (verification_status = 'verified');