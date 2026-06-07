-- Add Paystack subscription ID tracking to user_subscriptions
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS paystack_subscription_id TEXT;
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS paystack_subscription_code TEXT;
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS next_payment_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS payment_provider TEXT DEFAULT 'paystack';

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_paystack_subscription_id ON user_subscriptions(paystack_subscription_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_paystack_subscription_code ON user_subscriptions(paystack_subscription_code);

-- Add subscription management columns
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE user_subscriptions ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;