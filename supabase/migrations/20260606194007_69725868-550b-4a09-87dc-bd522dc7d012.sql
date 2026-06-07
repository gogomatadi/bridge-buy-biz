
-- Service type and status enums
DO $$ BEGIN
  CREATE TYPE public.home_service_type AS ENUM ('cleaning','gardening','handyman');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.service_booking_status AS ENUM (
    'draft','pending_payment','paid','provider_assigned','confirmed',
    'in_progress','completed','cancelled','refunded','disputed','no_show'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_recurrence AS ENUM ('once_off','weekly','biweekly');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.service_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id uuid,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  service_type public.home_service_type NOT NULL,
  status public.service_booking_status NOT NULL DEFAULT 'draft',
  service_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  street_address text NOT NULL,
  city text NOT NULL,
  state_province text NOT NULL,
  postal_code text,
  country text NOT NULL DEFAULT 'South Africa',
  latitude numeric,
  longitude numeric,
  scheduled_date date NOT NULL,
  scheduled_time time NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 120,
  recurrence public.booking_recurrence NOT NULL DEFAULT 'once_off',
  parent_booking_id uuid REFERENCES public.service_bookings(id) ON DELETE SET NULL,
  preferred_provider_id uuid,
  assigned_provider_id uuid,
  price_estimate numeric NOT NULL DEFAULT 0,
  final_price numeric,
  currency text NOT NULL DEFAULT 'ZAR',
  notes text,
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.service_bookings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_bookings TO authenticated;
GRANT ALL ON public.service_bookings TO service_role;

ALTER TABLE public.service_bookings ENABLE ROW LEVEL SECURITY;

-- Anyone can create a booking (anon-friendly checkout)
CREATE POLICY "Anyone can create service bookings"
  ON public.service_bookings FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Customers can view bookings tied to their user_id
CREATE POLICY "Customers view own bookings"
  ON public.service_bookings FOR SELECT
  TO authenticated
  USING (auth.uid() = customer_user_id);

-- Customers can update their own bookings
CREATE POLICY "Customers update own bookings"
  ON public.service_bookings FOR UPDATE
  TO authenticated
  USING (auth.uid() = customer_user_id);

-- Assigned provider can view bookings (supplier OR service_provider)
CREATE POLICY "Assigned provider view bookings"
  ON public.service_bookings FOR SELECT
  TO authenticated
  USING (
    assigned_provider_id IN (
      SELECT id FROM public.service_provider_profiles WHERE user_id = auth.uid()
      UNION
      SELECT id FROM public.supplier_profiles WHERE user_id = auth.uid()
    )
  );

-- Assigned provider can update bookings
CREATE POLICY "Assigned provider update bookings"
  ON public.service_bookings FOR UPDATE
  TO authenticated
  USING (
    assigned_provider_id IN (
      SELECT id FROM public.service_provider_profiles WHERE user_id = auth.uid()
      UNION
      SELECT id FROM public.supplier_profiles WHERE user_id = auth.uid()
    )
  );

-- Admins full access
CREATE POLICY "Admins view all service bookings"
  ON public.service_bookings FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update all service bookings"
  ON public.service_bookings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete service bookings"
  ON public.service_bookings FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_service_bookings_customer ON public.service_bookings(customer_user_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_assigned ON public.service_bookings(assigned_provider_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_status ON public.service_bookings(status);
CREATE INDEX IF NOT EXISTS idx_service_bookings_date ON public.service_bookings(scheduled_date);

CREATE TRIGGER update_service_bookings_updated_at
  BEFORE UPDATE ON public.service_bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
