import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { createHmac } from 'https://deno.land/std@0.177.0/node/crypto.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-paystack-signature',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    
    if (!paystackSecretKey) {
      throw new Error('Paystack secret key not configured');
    }

    // Verify webhook signature
    const signature = req.headers.get('x-paystack-signature');
    const body = await req.text();
    
    const hash = createHmac('sha512', paystackSecretKey)
      .update(body)
      .digest('hex');

    if (hash !== signature) {
      console.error('Invalid webhook signature');
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 401,
        }
      );
    }

    const event = JSON.parse(body);
    console.log('Paystack webhook event:', event.event);

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Helper function to send email notification
    const sendEmail = async (email: string, eventType: string, data: any) => {
      try {
        const { data: emailData, error: emailError } = await supabaseClient.functions.invoke('send-subscription-email', {
          body: {
            to: email,
            eventType,
            data,
          },
        });
        if (emailError) {
          console.error('Failed to send email:', emailError);
        } else {
          console.log('Email sent successfully:', emailData);
        }
      } catch (error) {
        console.error('Error invoking email function:', error);
      }
    };

    // Handle different event types
    switch (event.event) {
      case 'charge.success':
        const reference = event.data.reference;
        
        // Update transaction status
        const { data: transaction } = await supabaseClient
          .from('paystack_transactions')
          .update({
            status: 'success',
            verified_at: new Date().toISOString(),
            paystack_response: event.data,
          })
          .eq('reference', reference)
          .select()
          .single();

        if (transaction) {
          console.log(`Transaction ${reference} marked as successful via webhook`);
          
          // Send notification
          await supabaseClient
            .from('payment_notifications')
            .insert({
              user_id: transaction.user_id,
              notification_type: 'payment_success',
              title: 'Payment Confirmed',
              message: `Your payment of R${transaction.amount} has been confirmed.`,
            });

          // Send email notification
          const { data: userData } = await supabaseClient.auth.admin.getUserById(transaction.user_id);
          if (userData?.user?.email) {
            await sendEmail(userData.user.email, 'payment_success', {
              amount: transaction.amount,
              currency: transaction.currency || 'ZAR',
            });
          }
        }
        break;

      case 'subscription.create':
        console.log('Subscription created event:', event.data.subscription_code);
        
        // Get subscription details
        const subCode = event.data.subscription_code;
        const customerEmail = event.data.customer.email;
        
        // Find the transaction
        const { data: subTransaction } = await supabaseClient
          .from('paystack_transactions')
          .select('*')
          .eq('metadata->>subscription_code', subCode)
          .single();

        if (subTransaction) {
          // Create user subscription record
          const nextPaymentDate = new Date(event.data.next_payment_date);
          const endDate = new Date(nextPaymentDate);

          await supabaseClient
            .from('user_subscriptions')
            .insert({
              user_id: subTransaction.user_id,
              supplier_id: subTransaction.supplier_id,
              plan_id: subTransaction.plan_id,
              billing_cycle: subTransaction.billing_cycle,
              status: 'active',
              payment_provider: 'paystack',
              paystack_subscription_code: subCode,
              paystack_subscription_id: event.data.id?.toString(),
              start_date: new Date().toISOString(),
              end_date: endDate.toISOString(),
              next_payment_date: nextPaymentDate.toISOString(),
            });

          // Update supplier premium status
          if (subTransaction.supplier_id) {
            await supabaseClient
              .from('supplier_profiles')
              .update({ is_premium: true })
              .eq('id', subTransaction.supplier_id);
          }

          console.log(`Subscription ${subCode} activated for user ${subTransaction.user_id}`);

          // Send welcome email
          const { data: userData } = await supabaseClient.auth.admin.getUserById(subTransaction.user_id);
          if (userData?.user?.email) {
            await sendEmail(userData.user.email, 'subscription_created', {
              planName: subTransaction.plan_name,
              amount: subTransaction.amount,
              currency: subTransaction.currency || 'ZAR',
              nextPaymentDate: nextPaymentDate.toISOString(),
            });
          }
        }
        break;

      case 'subscription.disable':
        console.log('Subscription disabled event:', event.data.subscription_code);
        
        // Update subscription status to cancelled
        await supabaseClient
          .from('user_subscriptions')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
          })
          .eq('paystack_subscription_code', event.data.subscription_code);

        // Send notification
        const { data: disabledSub } = await supabaseClient
          .from('user_subscriptions')
          .select('user_id, supplier_id')
          .eq('paystack_subscription_code', event.data.subscription_code)
          .single();

        if (disabledSub) {
          await supabaseClient
            .from('payment_notifications')
            .insert({
              user_id: disabledSub.user_id,
              notification_type: 'subscription_cancelled',
              title: 'Subscription Cancelled',
              message: 'Your subscription has been cancelled.',
            });

          // Update supplier premium status if no other active subscriptions
          if (disabledSub.supplier_id) {
            const { data: activeSubs } = await supabaseClient
              .from('user_subscriptions')
              .select('id')
              .eq('supplier_id', disabledSub.supplier_id)
              .eq('status', 'active');

            if (!activeSubs || activeSubs.length === 0) {
              await supabaseClient
                .from('supplier_profiles')
                .update({ is_premium: false })
                .eq('id', disabledSub.supplier_id);
            }
          }

          // Send cancellation email
          const { data: userData } = await supabaseClient.auth.admin.getUserById(disabledSub.user_id);
          if (userData?.user?.email) {
            await sendEmail(userData.user.email, 'subscription_cancelled', {});
          }
        }
        break;

      case 'subscription.enable':
        console.log('Subscription enabled event:', event.data.subscription_code);
        
        // Reactivate subscription
        await supabaseClient
          .from('user_subscriptions')
          .update({
            status: 'active',
            cancelled_at: null,
          })
          .eq('paystack_subscription_code', event.data.subscription_code);

        // Send notification
        const { data: enabledSub } = await supabaseClient
          .from('user_subscriptions')
          .select('user_id, supplier_id')
          .eq('paystack_subscription_code', event.data.subscription_code)
          .single();

        if (enabledSub) {
          await supabaseClient
            .from('payment_notifications')
            .insert({
              user_id: enabledSub.user_id,
              notification_type: 'subscription_renewed',
              title: 'Subscription Renewed',
              message: 'Your subscription has been reactivated.',
            });

          // Update supplier premium status
          if (enabledSub.supplier_id) {
            await supabaseClient
              .from('supplier_profiles')
              .update({ is_premium: true })
              .eq('id', enabledSub.supplier_id);
          }

          // Send reactivation email
          const { data: userData } = await supabaseClient.auth.admin.getUserById(enabledSub.user_id);
          if (userData?.user?.email) {
            await sendEmail(userData.user.email, 'subscription_renewed', {});
          }
        }
        break;

      case 'subscription.not_renew':
        console.log('Subscription not renewing:', event.data.subscription_code);
        
        // Mark subscription as expiring
        await supabaseClient
          .from('user_subscriptions')
          .update({
            auto_renew: false,
          })
          .eq('paystack_subscription_code', event.data.subscription_code);
        break;

      case 'invoice.payment_failed':
        console.log('Subscription payment failed:', event.data.subscription_code);
        
        // Notify user about failed payment
        const { data: failedSub } = await supabaseClient
          .from('user_subscriptions')
          .select('user_id')
          .eq('paystack_subscription_code', event.data.subscription_code)
          .single();

        if (failedSub) {
          await supabaseClient
            .from('payment_notifications')
            .insert({
              user_id: failedSub.user_id,
              notification_type: 'payment_failed',
              title: 'Payment Failed',
              message: 'Your subscription payment failed. Please update your payment method.',
            });

          // Send payment failed email
          const { data: userData } = await supabaseClient.auth.admin.getUserById(failedSub.user_id);
          if (userData?.user?.email) {
            await sendEmail(userData.user.email, 'payment_failed', {
              amount: event.data.amount ? (event.data.amount / 100) : 0,
              currency: event.data.currency || 'ZAR',
            });
          }
        }
        break;

      default:
        console.log(`Unhandled event type: ${event.event}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in paystack-webhook:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});