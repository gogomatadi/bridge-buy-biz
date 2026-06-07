import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { PaymentFactory } from '../_shared/payment-factory.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { promotionType, duration } = await req.json();

    // Get supplier profile
    const { data: supplierProfile, error: supplierError } = await supabase
      .from('supplier_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (supplierError || !supplierProfile) {
      throw new Error('Supplier profile not found');
    }

    // Calculate price based on promotion type and duration
    const prices: Record<string, number> = {
      'featured': 99.99,
      'banner': 199.99,
      'sponsored': 149.99,
    };

    const basePrice = prices[promotionType] || 99.99;
    const durationMultiplier = duration / 30; // Duration in days, base price is for 30 days
    const totalAmount = basePrice * durationMultiplier;

    // Get payment provider (defaults to PayPal)
    const paymentProvider = PaymentFactory.getProvider();

    // Create order using the payment provider
    const orderResponse = await paymentProvider.createOrder({
      amount: totalAmount,
      currency: 'USD',
      description: `${promotionType} promotion for ${duration} days`,
      metadata: {
        supplier_id: supplierProfile.id,
        promotion_type: promotionType,
        duration: duration,
      },
      returnUrl: `${req.headers.get('origin')}/promotions?success=true`,
      cancelUrl: `${req.headers.get('origin')}/promotions?cancelled=true`,
    });

    return new Response(
      JSON.stringify({ 
        orderId: orderResponse.orderId,
        approvalUrl: orderResponse.approvalUrl,
        provider: paymentProvider.name,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in create-paypal-order:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
