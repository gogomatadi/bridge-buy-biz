import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const reference = url.searchParams.get('reference');

    if (!reference) {
      throw new Error('Reference parameter is required');
    }

    console.log(`Verifying Paystack payment for reference: ${reference}`);

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    
    if (!paystackSecretKey) {
      throw new Error('Paystack secret key not configured');
    }

    // Verify transaction with Paystack
    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${paystackSecretKey}`,
        },
      }
    );

    const verifyData = await verifyResponse.json();

    console.log(`Paystack verification response:`, JSON.stringify(verifyData, null, 2));

    if (!verifyResponse.ok || !verifyData.status) {
      console.error('Paystack verification failed:', verifyData);
      throw new Error(verifyData.message || 'Failed to verify payment');
    }

    const transactionData = verifyData.data;
    const isSuccessful = transactionData.status === 'success';

    console.log(`Payment verification result: ${transactionData.status}`);
    console.log(`Transaction amount: ${transactionData.amount / 100} ZAR`);
    console.log(`Transaction channel: ${transactionData.channel}`);

    // Update transaction in database
    const { data: transaction, error: fetchError } = await supabaseClient
      .from('paystack_transactions')
      .select('*')
      .eq('reference', reference)
      .single();

    if (fetchError || !transaction) {
      console.error('Transaction not found in database:', fetchError);
      throw new Error('Transaction not found');
    }

    console.log(`Found transaction in database: ${transaction.id}`);

    const { error: updateError } = await supabaseClient
      .from('paystack_transactions')
      .update({
        status: isSuccessful ? 'success' : 'failed',
        verified_at: new Date().toISOString(),
        paystack_response: transactionData,
      })
      .eq('reference', reference);

    if (updateError) {
      console.error('Failed to update transaction:', updateError);
      throw updateError;
    }

    console.log('Transaction status updated in database');

    // If successful and it's a subscription payment, create/update subscription
    if (isSuccessful && transaction.payment_type === 'subscription' && transaction.plan_id) {
      console.log('Creating subscription for transaction...');
      
      const billingCycle = transaction.billing_cycle || 'monthly';
      const endDate = new Date();
      
      if (billingCycle === 'annual') {
        endDate.setFullYear(endDate.getFullYear() + 1);
      } else if (billingCycle === 'quarterly') {
        endDate.setMonth(endDate.getMonth() + 3);
      } else {
        endDate.setMonth(endDate.getMonth() + 1);
      }

      const { error: subError } = await supabaseClient
        .from('user_subscriptions')
        .insert({
          user_id: transaction.user_id,
          supplier_id: transaction.supplier_id,
          plan_id: transaction.plan_id,
          billing_cycle: billingCycle,
          status: 'active',
          start_date: new Date().toISOString(),
          end_date: endDate.toISOString(),
          payment_provider: 'paystack',
        });

      if (subError) {
        console.error('Failed to create subscription:', subError);
      } else {
        console.log('Subscription created successfully');

        // Update supplier premium status
        if (transaction.supplier_id) {
          const { error: premiumError } = await supabaseClient
            .from('supplier_profiles')
            .update({ is_premium: true })
            .eq('id', transaction.supplier_id);
          
          if (premiumError) {
            console.error('Failed to update premium status:', premiumError);
          } else {
            console.log('Supplier premium status updated');
          }
        }
      }

      // Create invoice
      try {
        const { data: invoiceNumber } = await supabaseClient.rpc('generate_invoice_number');
        
        if (invoiceNumber) {
          const { error: invoiceError } = await supabaseClient.from('invoices').insert({
            user_id: transaction.user_id,
            supplier_id: transaction.supplier_id,
            invoice_number: invoiceNumber,
            invoice_type: 'subscription',
            billing_name: transactionData.customer?.email || transaction.user_id,
            billing_email: transactionData.customer?.email || '',
            amount: transaction.amount,
            total_amount: transaction.amount,
            currency: transaction.currency,
            status: 'paid',
            payment_provider: 'paystack',
            payment_id: reference,
            payment_date: new Date().toISOString(),
            related_id: transaction.plan_id,
          });

          if (invoiceError) {
            console.error('Failed to create invoice:', invoiceError);
          } else {
            console.log('Invoice created successfully');
          }
        }
      } catch (invoiceGenError) {
        console.error('Error generating invoice:', invoiceGenError);
      }

      // Update revenue analytics
      try {
        await supabaseClient.rpc('update_revenue_analytics', {
          p_date: new Date().toISOString().split('T')[0],
          p_amount: transaction.amount,
          p_type: 'subscription',
          p_currency: transaction.currency,
        });
        console.log('Revenue analytics updated');
      } catch (analyticsError) {
        console.error('Error updating analytics:', analyticsError);
      }
    }

    // Create payment notification
    const notificationTitle = isSuccessful ? 'Payment Successful' : 'Payment Failed';
    const notificationMessage = isSuccessful 
      ? `Your payment of R${transaction.amount} has been processed successfully.`
      : `Your payment of R${transaction.amount} could not be processed.`;

    const { error: notifError } = await supabaseClient
      .from('payment_notifications')
      .insert({
        user_id: transaction.user_id,
        notification_type: isSuccessful ? 'payment_success' : 'payment_failed',
        title: notificationTitle,
        message: notificationMessage,
        related_invoice_id: null,
      });

    if (notifError) {
      console.error('Failed to create notification:', notifError);
    } else {
      console.log('Payment notification created');
    }

    // Redirect to success/failure page
    const appUrl = transaction.metadata?.app_url || Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || '';
    const redirectUrl = isSuccessful
      ? `${appUrl}/payment/success?reference=${reference}&amount=${transaction.amount}&type=${transaction.payment_type}`
      : `${appUrl}/payment/failed?reference=${reference}`;

    console.log(`Redirecting to: ${redirectUrl}`);

    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        'Location': redirectUrl,
      },
    });
  } catch (error) {
    console.error('Error in verify-paystack-payment:', error);
    
    // Redirect to error page
    const appUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || '';
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorUrl = `${appUrl}/payment/failed?error=${encodeURIComponent(errorMessage)}`;
    
    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        'Location': errorUrl,
      },
    });
  }
});