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
    const url = new URL(req.url);
    const checkoutId = url.searchParams.get('checkoutId') || url.searchParams.get('id');

    console.log('Verifying Peach payment:', checkoutId);

    if (!checkoutId) {
      console.error('No checkout ID provided');
      return Response.redirect(`${getAppUrl()}/payment/failed?error=no_checkout_id`);
    }

    // Get Peach Payment credentials
    const entityId = Deno.env.get('PEACH_ENTITY_ID');
    const accessToken = Deno.env.get('PEACH_ACCESS_TOKEN');
    const mode = Deno.env.get('PEACH_MODE') || 'test';

    if (!entityId || !accessToken) {
      console.error('Peach Payment credentials not configured');
      return Response.redirect(`${getAppUrl()}/payment/failed?error=config_missing`);
    }

    const apiUrl = mode === 'live' 
      ? 'https://oppwa.com/v1' 
      : 'https://test.oppwa.com/v1';

    // Get payment status
    const response = await fetch(
      `${apiUrl}/checkouts/${checkoutId}/payment?entityId=${entityId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    const result = await response.json();
    console.log('Peach payment verification response:', result);

    if (!response.ok) {
      console.error('Failed to verify payment:', result);
      return Response.redirect(
        `${getAppUrl()}/payment/failed?error=verification_failed&message=${encodeURIComponent(result.result?.description || 'Failed to verify payment')}`
      );
    }

    // Check if payment was successful
    // Success codes: 000.000.000, 000.100.110, 000.100.111, 000.100.112
    const successPattern = /^(000\.000\.|000\.100\.1)/;
    const isSuccess = successPattern.test(result.result?.code || '');

    if (!isSuccess) {
      console.error('Payment failed with code:', result.result?.code);
      return Response.redirect(
        `${getAppUrl()}/payment/failed?error=payment_declined&message=${encodeURIComponent(result.result?.description || 'Payment was declined')}`
      );
    }

    // Extract metadata from payment result
    const userId = result.customParameters?.userId;
    const paymentType = result.customParameters?.paymentType;
    const reference = result.customParameters?.reference || result.merchantTransactionId;
    const supplierId = result.customParameters?.supplierId;
    const planId = result.customParameters?.planId;
    const planName = result.customParameters?.planName;
    const billingCycle = result.customParameters?.billingCycle;

    console.log('Payment metadata:', { userId, paymentType, reference, supplierId });

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Store transaction record
    const transactionData = {
      user_id: userId,
      supplier_id: supplierId || null,
      reference: reference,
      amount: parseFloat(result.amount),
      currency: result.currency,
      status: 'success',
      payment_type: paymentType,
      payment_provider: 'peach',
      plan_id: planId || null,
      plan_name: planName || null,
      billing_cycle: billingCycle || null,
      metadata: {
        checkoutId: result.id,
        paymentBrand: result.paymentBrand,
        paymentType: result.paymentType,
        descriptor: result.descriptor,
        resultCode: result.result?.code,
        resultDescription: result.result?.description,
        registrationId: result.registrationId, // For recurring payments
      },
    };

    console.log('Storing transaction:', transactionData);

    // Store in appropriate table based on payment type
    if (paymentType === 'subscription' && planId) {
      // Create subscription record
      const endDate = billingCycle === 'annual' 
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      const { error: subError } = await supabaseAdmin
        .from('user_subscriptions')
        .insert({
          user_id: userId,
          supplier_id: supplierId,
          plan_id: planId,
          status: 'active',
          billing_cycle: billingCycle || 'monthly',
          payment_provider: 'peach',
          end_date: endDate.toISOString(),
          peach_registration_id: result.registrationId,
        });

      if (subError) {
        console.error('Error creating subscription:', subError);
      }
    }

    // Generate and store invoice
    const { data: invoiceData, error: invoiceError } = await supabaseAdmin
      .from('invoices')
      .insert({
        user_id: userId,
        supplier_id: supplierId || null,
        invoice_type: paymentType,
        related_id: planId || null,
        amount: parseFloat(result.amount),
        total_amount: parseFloat(result.amount),
        status: 'paid',
        payment_provider: 'peach',
        payment_id: result.id,
        billing_name: result.customer?.givenName || 'Customer',
        billing_email: result.customer?.email || '',
        currency: result.currency,
        payment_date: new Date().toISOString(),
      })
      .select()
      .single();

    if (invoiceError) {
      console.error('Error creating invoice:', invoiceError);
    }

    // Create payment notification
    await supabaseAdmin
      .from('payment_notifications')
      .insert({
        user_id: userId,
        notification_type: 'payment_success',
        title: 'Payment Successful',
        message: `Your ${paymentType} payment of ${result.currency} ${result.amount} was successful.`,
        related_invoice_id: invoiceData?.id,
      });

    // Redirect to success page
    const successUrl = new URL(`${getAppUrl()}/payment/success`);
    successUrl.searchParams.set('reference', reference);
    successUrl.searchParams.set('amount', result.amount);
    successUrl.searchParams.set('currency', result.currency);
    if (invoiceData?.invoice_number) {
      successUrl.searchParams.set('invoice', invoiceData.invoice_number);
    }

    return Response.redirect(successUrl.toString());
  } catch (error) {
    console.error('Error in verify-peach-payment:', error);
    const errorMessage = error instanceof Error ? error.message : 'An error occurred';
    return Response.redirect(
      `${getAppUrl()}/payment/failed?error=server_error&message=${encodeURIComponent(errorMessage)}`
    );
  }
});

function getAppUrl(): string {
  return Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || 
         'https://id-preview--b8e4926d-30fd-4251-8f20-bb75bb96bdd9.lovable.app';
}