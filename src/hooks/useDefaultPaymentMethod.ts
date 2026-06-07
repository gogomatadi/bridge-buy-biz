import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type PaymentProvider = 'paystack' | 'peach' | 'paypal';

interface PaymentPreference {
  provider: PaymentProvider;
  is_enabled: boolean;
}

export const useDefaultPaymentMethod = () => {
  const [defaultProvider, setDefaultProvider] = useState<PaymentProvider | null>(null);
  const [enabledProviders, setEnabledProviders] = useState<PaymentProvider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentPreferences();
  }, []);

  const fetchPaymentPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('user_payment_preferences')
        .select('provider, is_default, is_enabled')
        .eq('is_enabled', true)
        .order('is_default', { ascending: false });

      if (error) {
        console.error('Error fetching payment preferences:', error);
        return;
      }

      if (data && data.length > 0) {
        const preferences = data as PaymentPreference[];
        
        // Get default provider
        const defaultPref = data.find(p => p.is_default);
        if (defaultPref) {
          setDefaultProvider(defaultPref.provider as PaymentProvider);
        } else {
          // If no default, use first enabled one
          setDefaultProvider(data[0].provider as PaymentProvider);
        }

        // Get all enabled providers
        setEnabledProviders(preferences.map(p => p.provider));
      } else {
        // No preferences set, default to Paystack
        setDefaultProvider('paystack');
        setEnabledProviders(['paystack', 'peach', 'paypal']);
      }
    } catch (error) {
      console.error('Error:', error);
      // Fallback to Paystack
      setDefaultProvider('paystack');
      setEnabledProviders(['paystack', 'peach', 'paypal']);
    } finally {
      setLoading(false);
    }
  };

  return {
    defaultProvider,
    enabledProviders,
    loading,
    refresh: fetchPaymentPreferences,
  };
};