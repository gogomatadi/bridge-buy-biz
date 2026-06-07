-- Add Peach Payment support to user_subscriptions table
ALTER TABLE user_subscriptions
ADD COLUMN IF NOT EXISTS peach_registration_id TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_peach_registration 
ON user_subscriptions(peach_registration_id) 
WHERE peach_registration_id IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN user_subscriptions.peach_registration_id IS 'Peach Payments registration ID for recurring payments';