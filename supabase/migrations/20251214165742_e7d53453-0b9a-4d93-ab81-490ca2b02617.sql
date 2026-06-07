-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'accepted', 'rejected', 'rescheduled', 'cancelled', 'completed');

-- Create enum for provider type
CREATE TYPE public.provider_type AS ENUM ('supplier', 'service_provider');

-- Create bookings table
CREATE TABLE public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL,
    provider_type provider_type NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    requested_date DATE NOT NULL,
    requested_time TIME NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    service_type TEXT,
    service_description TEXT,
    customer_requirements TEXT,
    status booking_status NOT NULL DEFAULT 'pending',
    provider_notes TEXT,
    rejection_reason TEXT,
    proposed_new_date DATE,
    proposed_new_time TIME,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create calendar availability table (for blocking off times)
CREATE TABLE public.calendar_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL,
    provider_type provider_type NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_blocked BOOLEAN NOT NULL DEFAULT true,
    block_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(provider_id, date, start_time)
);

-- Create calendar sync settings table
CREATE TABLE public.calendar_sync_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    provider_id UUID NOT NULL,
    provider_type provider_type NOT NULL,
    google_calendar_id TEXT,
    google_access_token TEXT,
    google_refresh_token TEXT,
    sync_enabled BOOLEAN NOT NULL DEFAULT false,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(provider_id, provider_type)
);

-- Enable RLS
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_sync_settings ENABLE ROW LEVEL SECURITY;

-- Bookings policies
-- Anyone can create a booking (customers don't need to be logged in)
CREATE POLICY "Anyone can create bookings"
ON public.bookings
FOR INSERT
WITH CHECK (true);

-- Suppliers can view bookings for their profile
CREATE POLICY "Suppliers can view their bookings"
ON public.bookings
FOR SELECT
USING (
    (provider_type = 'supplier' AND provider_id IN (
        SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    ))
);

-- Service providers can view bookings for their profile
CREATE POLICY "Service providers can view their bookings"
ON public.bookings
FOR SELECT
USING (
    (provider_type = 'service_provider' AND provider_id IN (
        SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    ))
);

-- Suppliers can update their bookings
CREATE POLICY "Suppliers can update their bookings"
ON public.bookings
FOR UPDATE
USING (
    (provider_type = 'supplier' AND provider_id IN (
        SELECT id FROM supplier_profiles WHERE user_id = auth.uid()
    ))
);

-- Service providers can update their bookings
CREATE POLICY "Service providers can update their bookings"
ON public.bookings
FOR UPDATE
USING (
    (provider_type = 'service_provider' AND provider_id IN (
        SELECT id FROM service_provider_profiles WHERE user_id = auth.uid()
    ))
);

-- Calendar availability policies
-- Public can view availability (to see blocked times when booking)
CREATE POLICY "Public can view calendar availability"
ON public.calendar_availability
FOR SELECT
USING (true);

-- Suppliers can manage their availability
CREATE POLICY "Suppliers can manage their availability"
ON public.calendar_availability
FOR ALL
USING (
    (provider_type = 'supplier' AND provider_id IN (
        SELECT id FROM supplier_profiles WHERE user_id = auth.uid() AND is_premium = true
    ))
);

-- Service providers can manage their availability
CREATE POLICY "Service providers can manage their availability"
ON public.calendar_availability
FOR ALL
USING (
    (provider_type = 'service_provider' AND provider_id IN (
        SELECT id FROM service_provider_profiles WHERE user_id = auth.uid() AND is_premium = true
    ))
);

-- Calendar sync settings policies
CREATE POLICY "Users can manage their sync settings"
ON public.calendar_sync_settings
FOR ALL
USING (auth.uid() = user_id);

-- Create updated_at triggers
CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON public.bookings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_calendar_availability_updated_at
    BEFORE UPDATE ON public.calendar_availability
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_calendar_sync_settings_updated_at
    BEFORE UPDATE ON public.calendar_sync_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();