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

    const { subscriptionId } = await req.json();

    // Get payment provider (defaults to PayPal)
    const paymentProvider = PaymentFactory.getProvider();

    // Get subscription details
    const subscriptionData = await paymentProvider.getSubscription(subscriptionId);

    // Check if subscription is active
    if (subscriptionData.status !== 'active') {
      throw new Error('Subscription is not active');
    }

    // Extract metadata
    const { supplier_id, plan_id, billing_cycle } = subscriptionData.metadata;

    // Calculate end date based on billing cycle
    const endDate = new Date();
    if (billing_cycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    // Create or update subscription record
    const { data: subscription, error: subscriptionError } = await supabase
      .from('user_subscriptions')
      .upsert({
        user_id: user.id,
        supplier_id,
        plan_id,
        billing_cycle,
        start_date: new Date().toISOString(),
        end_date: endDate.toISOString(),
        status: 'active',
        auto_renew: true,
      })
      .select()
      .single();

    if (subscriptionError) {
      console.error('Error creating subscription:', subscriptionError);
      throw new Error('Failed to create subscription');
    }

    // Update supplier profile to premium
    const { error: updateError } = await supabase
      .from('supplier_profiles')
      .update({ is_premium: true })
      .eq('id', supplier_id);

    if (updateError) {
      console.error('Error updating supplier profile:', updateError);
    }

    // Get plan details for invoice
    const { data: plan } = await supabase
      .from('subscription_plans')
      .select('price_monthly, price_annual')
      .eq('id', plan_id)
      .single();

    const amount = billing_cycle === 'monthly' 
      ? (plan?.price_monthly || 0) 
      : (plan?.price_annual || 0);

    // Generate invoice
    await supabase.functions.invoke('generate-invoice', {
      body: {
        invoiceType: 'subscription',
        relatedId: subscription.id,
        amount,
        currency: 'USD',
        taxRate: 0,
        paymentProvider: paymentProvider.name,
        paymentId: subscriptionData.subscriptionId,
        supplierId: supplier_id,
      },
    });

    return new Response(
      JSON.stringify({ 
        success: true,
        subscription,
        paymentSubscriptionId: subscriptionData.subscriptionId,
        provider: paymentProvider.name,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in activate-paypal-subscription:', error);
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
