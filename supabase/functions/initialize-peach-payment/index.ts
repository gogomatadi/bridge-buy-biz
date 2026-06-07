import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      console.error('Authentication error:', authError);
      return new Response(
        JSON.stringify({ success: false, error: 'Not authenticated' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        }
      );
    }

    const {
      email,
      amount,
      planId,
      planName,
      billingCycle,
      paymentType,
      supplierId,
      metadata = {},
      testMode = false,
    } = await req.json();

    console.log('Initializing Peach payment:', {
      email,
      amount,
      paymentType,
      testMode,
    });

    // Validate input
    if (!email || !amount || !paymentType) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        }
      );
    }

    // Get Peach Payment credentials
    const entityId = Deno.env.get('PEACH_ENTITY_ID');
    const accessToken = Deno.env.get('PEACH_ACCESS_TOKEN');
    const mode = testMode ? 'test' : (Deno.env.get('PEACH_MODE') || 'test');

    if (!entityId || !accessToken) {
      console.error('Peach Payment credentials not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Payment provider not configured' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500,
        }
      );
    }

    // Set API URL based on mode
    const apiUrl = mode === 'live' 
      ? 'https://oppwa.com/v1' 
      : 'https://test.oppwa.com/v1';

    // Generate unique reference
    const reference = `${paymentType}_${user.id}_${Date.now()}`;

    // Get app URL for callback
    const appUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || 
                   'https://id-preview--b8e4926d-30fd-4251-8f20-bb75bb96bdd9.lovable.app';
    
    const callbackUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/verify-peach-payment`;

    // Prepare checkout data
    const checkoutData = new URLSearchParams({
      entityId: entityId,
      amount: amount.toFixed(2),
      currency: 'ZAR',
      paymentType: paymentType === 'subscription' ? 'PA' : 'DB', // PA for pre-auth (recurring), DB for debit
      'customer.email': email,
      merchantTransactionId: reference,
      'customParameters[returnUrl]': callbackUrl,
      'customParameters[cancelUrl]': `${appUrl}/payment/failed`,
      'customParameters[userId]': user.id,
      'customParameters[paymentType]': paymentType,
      'customParameters[reference]': reference,
    });

    // Add subscription-specific parameters
    if (paymentType === 'subscription') {
      checkoutData.append('createRegistration', 'true');
      checkoutData.append('recurringType', 'REPEATED');
      if (planId) checkoutData.append('customParameters[planId]', planId);
      if (planName) checkoutData.append('customParameters[planName]', planName);
      if (billingCycle) checkoutData.append('customParameters[billingCycle]', billingCycle);
    }

    // Add supplier ID if present
    if (supplierId) {
      checkoutData.append('customParameters[supplierId]', supplierId);
    }

    console.log('Creating Peach checkout with URL:', apiUrl);

    // Create checkout session
    const response = await fetch(`${apiUrl}/checkouts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: checkoutData.toString(),
    });

    const result = await response.json();
    console.log('Peach checkout response:', result);

    if (!response.ok || result.result?.code !== '000.200.100') {
      console.error('Peach API error:', result);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: result.result?.description || 'Failed to initialize payment' 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        }
      );
    }

    // Return checkout ID - frontend will use this to render payment form
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          checkoutId: result.id,
          // Peach uses embedded form, so we return the checkout page URL
          authorization_url: `${appUrl}/peach-checkout?checkoutId=${result.id}`,
          reference: reference,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in initialize-peach-payment:', error);
    const errorMessage = error instanceof Error ? error.message : 'An error occurred';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});