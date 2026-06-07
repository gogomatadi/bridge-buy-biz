import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InitializePaymentRequest {
  email: string;
  amount: number;
  planId?: string;
  planName?: string;
  billingCycle?: string;
  paymentType: 'subscription' | 'promotion' | 'bulk_order';
  supplierId?: string;
  metadata?: Record<string, any>;
  testMode?: boolean;
}

Deno.serve(async (req) => {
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

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      console.error('Authentication failed - no user found');
      throw new Error('Not authenticated');
    }

    console.log(`User authenticated: ${user.id}`);

    const body: InitializePaymentRequest = await req.json();
    const { email, amount, planId, planName, billingCycle, paymentType, supplierId, metadata, testMode } = body;

    if (!email || !amount || !paymentType) {
      throw new Error('Missing required fields: email, amount, paymentType');
    }

    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    const paystackMode = Deno.env.get('PAYSTACK_MODE') || 'test';
    const isTestMode = testMode !== undefined ? testMode : (paystackMode === 'test');
    
    if (!paystackSecretKey) {
      throw new Error('Paystack secret key not configured');
    }

    // Verify the key matches the mode
    const keyPrefix = paystackSecretKey.substring(0, 7);
    if (isTestMode && !keyPrefix.includes('test')) {
      console.warn('Test mode requested but secret key appears to be live');
    } else if (!isTestMode && !keyPrefix.includes('live')) {
      console.warn('Live mode requested but secret key appears to be test');
    }

    const baseUrl = 'https://api.paystack.co';
    
    // Generate unique reference
    const reference = `${isTestMode ? 'test' : 'live'}_${paymentType}_${user.id.slice(0, 8)}_${Date.now()}`;

    console.log(`Initializing Paystack payment:
      - Mode: ${isTestMode ? 'TEST' : 'LIVE'}
      - Type: ${paymentType}
      - Amount: R${amount}
      - Email: ${email}
      - Reference: ${reference}`);

    // Convert amount to kobo (Paystack uses kobo for ZAR)
    const amountInKobo = Math.round(amount * 100);

    console.log(`Amount in kobo: ${amountInKobo}`);

    // Get the callback URL - this is where Paystack will redirect after payment
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const appUrl = supabaseUrl.replace('.supabase.co', '.lovable.app');
    const functionsUrl = `${supabaseUrl}/functions/v1`;
    const callbackUrl = `${functionsUrl}/verify-paystack-payment?reference=${reference}`;

    console.log(`Callback URL: ${callbackUrl}`);

    // Initialize transaction with Paystack
    const initResponse = await fetch(`${baseUrl}/transaction/initialize`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountInKobo,
        currency: 'ZAR',
        reference,
        callback_url: callbackUrl,
        metadata: {
          user_id: user.id,
          payment_type: paymentType,
          plan_id: planId,
          plan_name: planName,
          billing_cycle: billingCycle,
          supplier_id: supplierId,
          test_mode: isTestMode,
          ...metadata,
        },
      }),
    });

    const initData = await initResponse.json();

    console.log(`Paystack API response status: ${initResponse.status}`);
    console.log(`Paystack API response:`, JSON.stringify(initData, null, 2));

    if (!initResponse.ok || !initData.status) {
      console.error('Paystack initialization failed:', initData);
      throw new Error(initData.message || 'Failed to initialize payment');
    }

    console.log('Paystack transaction initialized successfully:', initData.data.reference);

    // Store transaction in database
    const transactionData = {
      user_id: user.id,
      supplier_id: supplierId,
      reference: initData.data.reference,
      amount,
      currency: 'ZAR',
      status: 'pending',
      payment_type: paymentType,
      plan_id: planId,
      plan_name: planName,
      billing_cycle: billingCycle,
      paystack_response: initData.data,
      metadata: {
        ...metadata,
        test_mode: isTestMode,
        app_url: appUrl,
      },
    };

    const { error: dbError } = await supabaseClient
      .from('paystack_transactions')
      .insert(transactionData);

    if (dbError) {
      console.error('Database error:', dbError);
      throw new Error(`Database error: ${dbError.message}`);
    }

    console.log('Transaction stored in database');

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          authorization_url: initData.data.authorization_url,
          access_code: initData.data.access_code,
          reference: initData.data.reference,
        },
        test_mode: isTestMode,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in initialize-paystack-payment:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
        details: error instanceof Error ? error.stack : undefined,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});