-- Create paystack_transactions table to track all Paystack payments
CREATE TABLE IF NOT EXISTS public.paystack_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  supplier_id UUID,
  reference TEXT NOT NULL UNIQUE,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_type TEXT NOT NULL,
  plan_id UUID,
  plan_name TEXT,
  billing_cycle TEXT,
  paystack_response JSONB,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB
);

-- Enable RLS
ALTER TABLE public.paystack_transactions ENABLE ROW LEVEL SECURITY;

-- Users can view their own transactions
CREATE POLICY "Users can view their own paystack transactions"
ON public.paystack_transactions
FOR SELECT
USING (auth.uid() = user_id);

-- Suppliers can view their transactions
CREATE POLICY "Suppliers can view their paystack transactions"
ON public.paystack_transactions
FOR SELECT
USING (supplier_id IN (
  SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
));

-- Create index for faster lookups
CREATE INDEX idx_paystack_transactions_reference ON public.paystack_transactions(reference);
CREATE INDEX idx_paystack_transactions_user_id ON public.paystack_transactions(user_id);
CREATE INDEX idx_paystack_transactions_status ON public.paystack_transactions(status);

-- Add trigger for updated_at
CREATE TRIGGER update_paystack_transactions_updated_at
BEFORE UPDATE ON public.paystack_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();