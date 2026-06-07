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

    const { planId, billingCycle } = await req.json();

    // Get or create supplier profile
    let { data: supplierProfile, error: supplierError } = await supabase
      .from('supplier_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    // If no supplier profile exists, create one
    if (supplierError || !supplierProfile) {
      const { data: newProfile, error: createError } = await supabase
        .from('supplier_profiles')
        .insert({
          user_id: user.id,
          company_name: user.email?.split('@')[0] || 'New Supplier',
          contact_email: user.email,
        })
        .select('id')
        .single();

      if (createError || !newProfile) {
        throw new Error('Failed to create supplier profile');
      }

      supplierProfile = newProfile;
    }

    // Get subscription plan details
    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError || !plan) {
      throw new Error('Subscription plan not found');
    }

    const amount = billingCycle === 'monthly' ? plan.price_monthly : plan.price_annual;

    // Get payment provider (defaults to PayPal)
    const paymentProvider = PaymentFactory.getProvider();

    // Create subscription
    console.log('Creating subscription with PayPal provider', {
      planId: plan.name.toLowerCase(),
      amount,
      billingCycle,
      supplierId: supplierProfile.id
    });

    const subscriptionResponse = await paymentProvider.createSubscription({
      planId: plan.name.toLowerCase(),
      planName: plan.name,
      amount: amount,
      currency: 'USD',
      interval: billingCycle,
      metadata: {
        supplier_id: supplierProfile.id,
        plan_id: planId,
        billing_cycle: billingCycle,
      },
      returnUrl: `${req.headers.get('origin')}/subscription?success=true&type=subscription`,
      cancelUrl: `${req.headers.get('origin')}/subscription?cancelled=true`,
    });

    console.log('Subscription created successfully', {
      subscriptionId: subscriptionResponse.subscriptionId,
      status: subscriptionResponse.status
    });

    return new Response(
      JSON.stringify({ 
        subscriptionId: subscriptionResponse.subscriptionId,
        approvalUrl: subscriptionResponse.approvalUrl,
        provider: paymentProvider.name,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in create-paypal-subscription:', error);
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
