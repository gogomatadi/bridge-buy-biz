-- Create table for user payment preferences
CREATE TABLE IF NOT EXISTS user_payment_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('paystack', 'peach', 'paypal')),
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, provider)
);

-- Create index for faster lookups
CREATE INDEX idx_user_payment_preferences_user_id ON user_payment_preferences(user_id);
CREATE INDEX idx_user_payment_preferences_default ON user_payment_preferences(user_id, is_default) WHERE is_default = true;

-- Enable RLS
ALTER TABLE user_payment_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own payment preferences"
ON user_payment_preferences
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own payment preferences"
ON user_payment_preferences
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own payment preferences"
ON user_payment_preferences
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own payment preferences"
ON user_payment_preferences
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_user_payment_preferences_updated_at
BEFORE UPDATE ON user_payment_preferences
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Function to ensure only one default payment method per user
CREATE OR REPLACE FUNCTION ensure_single_default_payment_method()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If setting a new default, unset all other defaults for this user
  IF NEW.is_default = true THEN
    UPDATE user_payment_preferences
    SET is_default = false
    WHERE user_id = NEW.user_id
      AND provider != NEW.provider
      AND is_default = true;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to maintain single default
CREATE TRIGGER maintain_single_default_payment_method
BEFORE INSERT OR UPDATE ON user_payment_preferences
FOR EACH ROW
WHEN (NEW.is_default = true)
EXECUTE FUNCTION ensure_single_default_payment_method();