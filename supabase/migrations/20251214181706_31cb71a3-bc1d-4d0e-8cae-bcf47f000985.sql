-- Drop and recreate the supplier view policy with PERMISSIVE instead of RESTRICTIVE
DROP POLICY IF EXISTS "Suppliers can view their own promotions" ON promotions;

CREATE POLICY "Suppliers can view their own promotions"
ON promotions
FOR SELECT
TO authenticated
USING (supplier_id IN (
  SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
));