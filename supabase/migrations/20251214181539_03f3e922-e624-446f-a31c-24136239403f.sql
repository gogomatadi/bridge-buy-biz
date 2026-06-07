-- Drop existing constraint and add new one with all promotion types
ALTER TABLE promotions DROP CONSTRAINT promotions_promotion_type_check;

ALTER TABLE promotions ADD CONSTRAINT promotions_promotion_type_check 
CHECK (promotion_type = ANY (ARRAY['featured', 'banner', 'sponsored', 'daily_featured', 'monthly_featured']::text[]));