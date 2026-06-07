
-- =========================================
-- 1. Admin role system
-- =========================================
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =========================================
-- 2. Expand verification on provider profiles
-- =========================================
ALTER TABLE public.supplier_profiles
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_submitted_at timestamptz;

ALTER TABLE public.service_provider_profiles
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_submitted_at timestamptz;

-- Migrate existing values to new vocabulary
UPDATE public.supplier_profiles
SET verification_status = CASE
  WHEN verification_status = 'verified' THEN 'approved'
  WHEN verification_status IS NULL OR verification_status = '' THEN 'pending'
  ELSE verification_status
END;

UPDATE public.service_provider_profiles
SET verification_status = CASE
  WHEN verification_status = 'verified' THEN 'approved'
  WHEN verification_status IS NULL OR verification_status = '' THEN 'pending'
  ELSE verification_status
END;

-- Validation triggers (use triggers, not CHECK, so values are flexible)
CREATE OR REPLACE FUNCTION public.validate_verification_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.verification_status NOT IN ('pending','submitted','under_review','approved','rejected','suspended') THEN
    RAISE EXCEPTION 'Invalid verification_status: %', NEW.verification_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_supplier_verification_status ON public.supplier_profiles;
CREATE TRIGGER validate_supplier_verification_status
BEFORE INSERT OR UPDATE OF verification_status ON public.supplier_profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_verification_status();

DROP TRIGGER IF EXISTS validate_service_provider_verification_status ON public.service_provider_profiles;
CREATE TRIGGER validate_service_provider_verification_status
BEFORE INSERT OR UPDATE OF verification_status ON public.service_provider_profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_verification_status();

-- =========================================
-- 3. Public visibility = approved only
-- =========================================
DROP POLICY IF EXISTS "Public can view verified supplier profiles" ON public.supplier_profiles;
DROP POLICY IF EXISTS "Authenticated users can view verified supplier profiles" ON public.supplier_profiles;
CREATE POLICY "Public can view approved supplier profiles"
ON public.supplier_profiles FOR SELECT TO anon, authenticated
USING (verification_status = 'approved');

DROP POLICY IF EXISTS "Public can view verified service provider profiles" ON public.service_provider_profiles;
DROP POLICY IF EXISTS "Authenticated users can view verified service provider profiles" ON public.service_provider_profiles;
CREATE POLICY "Public can view approved service provider profiles"
ON public.service_provider_profiles FOR SELECT TO anon, authenticated
USING (verification_status = 'approved');

-- Admins can see/update all profiles
DROP POLICY IF EXISTS "Admins can view all supplier profiles" ON public.supplier_profiles;
CREATE POLICY "Admins can view all supplier profiles"
ON public.supplier_profiles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update all supplier profiles" ON public.supplier_profiles;
CREATE POLICY "Admins can update all supplier profiles"
ON public.supplier_profiles FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all service provider profiles" ON public.service_provider_profiles;
CREATE POLICY "Admins can view all service provider profiles"
ON public.service_provider_profiles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update all service provider profiles" ON public.service_provider_profiles;
CREATE POLICY "Admins can update all service provider profiles"
ON public.service_provider_profiles FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- =========================================
-- 4. Pricing rules (seed for instant estimates)
-- =========================================
CREATE TABLE IF NOT EXISTS public.pricing_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type text NOT NULL,
  key text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'ZAR',
  is_active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (service_type, key)
);

GRANT SELECT ON public.pricing_rules TO anon, authenticated;
GRANT ALL ON public.pricing_rules TO service_role;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active pricing rules"
ON public.pricing_rules FOR SELECT TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Admins manage pricing rules"
ON public.pricing_rules FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER pricing_rules_updated_at
BEFORE UPDATE ON public.pricing_rules
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.pricing_rules (service_type, key, amount, description) VALUES
  ('cleaning','base',280,'Base cleaning visit (ZAR)'),
  ('cleaning','per_bedroom',80,'Per bedroom'),
  ('cleaning','per_bathroom',60,'Per bathroom'),
  ('cleaning','laundry',90,'Laundry add-on'),
  ('cleaning','ironing',80,'Ironing add-on'),
  ('cleaning','dishes',40,'Dishes add-on'),
  ('cleaning','deep_clean',250,'Deep clean upgrade'),
  ('cleaning','supplies',60,'Supplies provided by provider'),
  ('gardening','base',350,'Base gardening visit (ZAR)'),
  ('gardening','small',0,'Small garden'),
  ('gardening','medium',150,'Medium garden'),
  ('gardening','large',350,'Large garden'),
  ('gardening','grass_cutting',120,'Grass cutting'),
  ('gardening','hedge_trimming',150,'Hedge trimming'),
  ('gardening','waste_removal',180,'Waste removal'),
  ('handyman','base',400,'Base call-out fee (ZAR)'),
  ('handyman','urgent',200,'Urgent surcharge'),
  ('handyman','per_hour',280,'Per estimated hour')
ON CONFLICT (service_type, key) DO NOTHING;
