-- Create invoices table
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  supplier_id UUID,
  invoice_number TEXT NOT NULL UNIQUE,
  invoice_type TEXT NOT NULL CHECK (invoice_type IN ('promotion', 'subscription', 'bulk_order')),
  related_id UUID,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  tax_amount NUMERIC DEFAULT 0,
  total_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('draft', 'paid', 'refunded', 'cancelled')),
  payment_provider TEXT,
  payment_id TEXT,
  payment_date TIMESTAMP WITH TIME ZONE,
  due_date TIMESTAMP WITH TIME ZONE,
  billing_name TEXT NOT NULL,
  billing_email TEXT NOT NULL,
  billing_address TEXT,
  invoice_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create payment_methods table for saved cards
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  provider TEXT NOT NULL,
  provider_payment_method_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('card', 'bank_account', 'paypal')),
  is_default BOOLEAN NOT NULL DEFAULT false,
  card_last4 TEXT,
  card_brand TEXT,
  card_exp_month INTEGER,
  card_exp_year INTEGER,
  billing_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create revenue_analytics table
CREATE TABLE IF NOT EXISTS public.revenue_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  total_revenue NUMERIC NOT NULL DEFAULT 0,
  promotion_revenue NUMERIC NOT NULL DEFAULT 0,
  subscription_revenue NUMERIC NOT NULL DEFAULT 0,
  bulk_order_revenue NUMERIC NOT NULL DEFAULT 0,
  transaction_count INTEGER NOT NULL DEFAULT 0,
  active_subscriptions INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(date, currency)
);

-- Create payment_notifications table
CREATE TABLE IF NOT EXISTS public.payment_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('payment_success', 'payment_failed', 'subscription_renewal', 'subscription_cancelled', 'refund_processed')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_invoice_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for invoices
CREATE POLICY "Users can view their own invoices"
  ON public.invoices FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Suppliers can view their invoices"
  ON public.invoices FOR SELECT
  USING (supplier_id IN (
    SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
  ));

-- RLS Policies for payment_methods
CREATE POLICY "Users can manage their own payment methods"
  ON public.payment_methods FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for revenue_analytics (admin only - will be managed via service role)
CREATE POLICY "No direct access to revenue analytics"
  ON public.revenue_analytics FOR SELECT
  USING (false);

-- RLS Policies for payment_notifications
CREATE POLICY "Users can view their own payment notifications"
  ON public.payment_notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own payment notifications"
  ON public.payment_notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX idx_invoices_user_id ON public.invoices(user_id);
CREATE INDEX idx_invoices_supplier_id ON public.invoices(supplier_id);
CREATE INDEX idx_invoices_invoice_number ON public.invoices(invoice_number);
CREATE INDEX idx_invoices_payment_date ON public.invoices(payment_date);
CREATE INDEX idx_payment_methods_user_id ON public.payment_methods(user_id);
CREATE INDEX idx_revenue_analytics_date ON public.revenue_analytics(date);
CREATE INDEX idx_payment_notifications_user_id ON public.payment_notifications(user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payment_methods_updated_at
  BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to generate invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
  year TEXT;
  month TEXT;
  counter INTEGER;
  invoice_num TEXT;
BEGIN
  year := TO_CHAR(NOW(), 'YY');
  month := TO_CHAR(NOW(), 'MM');
  
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 8) AS INTEGER)), 0) + 1
  INTO counter
  FROM invoices
  WHERE invoice_number LIKE 'INV-' || year || month || '%';
  
  invoice_num := 'INV-' || year || month || LPAD(counter::TEXT, 4, '0');
  
  RETURN invoice_num;
END;
$$ LANGUAGE plpgsql;

-- Function to update revenue analytics
CREATE OR REPLACE FUNCTION update_revenue_analytics(
  p_date DATE,
  p_amount NUMERIC,
  p_type TEXT,
  p_currency TEXT DEFAULT 'USD'
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO revenue_analytics (date, total_revenue, promotion_revenue, subscription_revenue, bulk_order_revenue, transaction_count, currency)
  VALUES (
    p_date,
    CASE WHEN p_type = 'all' THEN p_amount ELSE 0 END,
    CASE WHEN p_type = 'promotion' THEN p_amount ELSE 0 END,
    CASE WHEN p_type = 'subscription' THEN p_amount ELSE 0 END,
    CASE WHEN p_type = 'bulk_order' THEN p_amount ELSE 0 END,
    1,
    p_currency
  )
  ON CONFLICT (date, currency) DO UPDATE SET
    total_revenue = revenue_analytics.total_revenue + CASE WHEN p_type = 'all' THEN p_amount ELSE 0 END,
    promotion_revenue = revenue_analytics.promotion_revenue + CASE WHEN p_type = 'promotion' THEN p_amount ELSE 0 END,
    subscription_revenue = revenue_analytics.subscription_revenue + CASE WHEN p_type = 'subscription' THEN p_amount ELSE 0 END,
    bulk_order_revenue = revenue_analytics.bulk_order_revenue + CASE WHEN p_type = 'bulk_order' THEN p_amount ELSE 0 END,
    transaction_count = revenue_analytics.transaction_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;