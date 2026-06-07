-- Add table for saved/favorite suppliers
CREATE TABLE public.saved_suppliers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL,
  supplier_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE(business_id, supplier_id)
);

ALTER TABLE public.saved_suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can manage their saved suppliers"
ON public.saved_suppliers
FOR ALL
USING (business_id IN (
  SELECT id FROM business_profiles WHERE user_id = auth.uid()
));

-- Add indexes for performance
CREATE INDEX idx_saved_suppliers_business ON saved_suppliers(business_id);
CREATE INDEX idx_saved_suppliers_supplier ON saved_suppliers(supplier_id);

-- Add table for order tracking
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL,
  supplier_id UUID NOT NULL,
  quote_request_id UUID REFERENCES quote_requests(id),
  order_number TEXT NOT NULL UNIQUE,
  total_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  delivery_address TEXT,
  delivery_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Businesses can view their orders"
ON public.orders
FOR SELECT
USING (business_id IN (
  SELECT id FROM business_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Suppliers can view their orders"
ON public.orders
FOR SELECT
USING (supplier_id IN (
  SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Businesses can create orders"
ON public.orders
FOR INSERT
WITH CHECK (business_id IN (
  SELECT id FROM business_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Suppliers can update their orders"
ON public.orders
FOR UPDATE
USING (supplier_id IN (
  SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
));

-- Add trigger for updated_at
CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add order items table
CREATE TABLE public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES supplier_products(id),
  product_name TEXT NOT NULL,
  quantity NUMERIC NOT NULL,
  unit_price NUMERIC NOT NULL,
  total_price NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Order items inherit order permissions"
ON public.order_items
FOR SELECT
USING (order_id IN (
  SELECT id FROM orders WHERE 
    business_id IN (SELECT id FROM business_profiles WHERE user_id = auth.uid())
    OR supplier_id IN (SELECT id FROM supplier_profiles WHERE user_id = auth.uid())
));

-- Add notifications table for quote updates
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications"
ON public.notifications
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
USING (auth.uid() = user_id);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;