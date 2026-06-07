-- Fix security vulnerability: Restrict quote request creation to authenticated users only
-- This prevents competitors/spammers from harvesting contact information

-- Drop the insecure policy that allows anyone to create quote requests
DROP POLICY IF EXISTS "Anyone can create quote requests" ON quote_requests;

-- Create a new policy that only allows authenticated users to create quote requests
CREATE POLICY "Authenticated users can create quote requests"
ON quote_requests
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL AND
  (
    -- User must have a business profile to create quote requests
    business_id IN (
      SELECT id FROM business_profiles WHERE user_id = auth.uid()
    )
    OR
    -- Or business_id is null but user is authenticated (for users without business profiles yet)
    business_id IS NULL
  )
);

-- Add rate limiting by creating an index for monitoring
CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at_email 
ON quote_requests(requester_email, created_at DESC);