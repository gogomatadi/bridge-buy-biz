import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ManageSubscriptionRequest {
  subscriptionCode: string;
  action: 'cancel' | 'enable' | 'disable';
  reason?: string;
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
      throw new Error('Not authenticated');
    }

    const body: ManageSubscriptionRequest = await req.json();
    const { subscriptionCode, action, reason } = body;

    if (!subscriptionCode || !action) {
      throw new Error('Missing required fields: subscriptionCode, action');
    }

    // Verify subscription belongs to user
    const { data: subscription, error: subError } = await supabaseClient
      .from('user_subscriptions')
      .select('*')
      .eq('paystack_subscription_code', subscriptionCode)
      .eq('user_id', user.id)
      .single();

    if (subError || !subscription) {
      throw new Error('Subscription not found or access denied');
    }

    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    
    if (!paystackSecretKey) {
      throw new Error('Paystack secret key not configured');
    }

    const baseUrl = 'https://api.paystack.co';
    let endpoint = '';
    let method = 'POST';
    let requestBody: any = {};

    switch (action) {
      case 'disable':
        endpoint = `${baseUrl}/subscription/disable`;
        requestBody = {
          code: subscriptionCode,
          token: subscription.paystack_subscription_id,
        };
        break;

      case 'enable':
        endpoint = `${baseUrl}/subscription/enable`;
        requestBody = {
          code: subscriptionCode,
          token: subscription.paystack_subscription_id,
        };
        break;

      case 'cancel':
        // For Paystack, cancel is the same as disable
        endpoint = `${baseUrl}/subscription/disable`;
        requestBody = {
          code: subscriptionCode,
          token: subscription.paystack_subscription_id,
        };
        break;

      default:
        throw new Error(`Invalid action: ${action}`);
    }

    console.log(`Managing subscription ${subscriptionCode}: ${action}`);

    const response = await fetch(endpoint, {
      method,
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (!response.ok || !data.status) {
      console.error('Paystack subscription management failed:', data);
      throw new Error(data.message || `Failed to ${action} subscription`);
    }

    console.log(`Subscription ${action} successful:`, data.message);

    // Update local database
    const updateData: any = {};

    if (action === 'disable' || action === 'cancel') {
      updateData.status = 'cancelled';
      updateData.cancelled_at = new Date().toISOString();
      if (reason) {
        updateData.cancellation_reason = reason;
      }
      updateData.auto_renew = false;
    } else if (action === 'enable') {
      updateData.status = 'active';
      updateData.cancelled_at = null;
      updateData.cancellation_reason = null;
      updateData.auto_renew = true;
    }

    const { error: updateError } = await supabaseClient
      .from('user_subscriptions')
      .update(updateData)
      .eq('paystack_subscription_code', subscriptionCode)
      .eq('user_id', user.id);

    if (updateError) {
      console.error('Failed to update subscription in database:', updateError);
    }

    // Create notification
    const notificationMessages = {
      cancel: 'Your subscription has been cancelled.',
      disable: 'Your subscription has been disabled.',
      enable: 'Your subscription has been reactivated.',
    };

    await supabaseClient
      .from('payment_notifications')
      .insert({
        user_id: user.id,
        notification_type: action === 'enable' ? 'subscription_renewed' : 'subscription_cancelled',
        title: action === 'enable' ? 'Subscription Activated' : 'Subscription Cancelled',
        message: notificationMessages[action],
      });

    // Send email notification
    try {
      const emailEventType = action === 'enable' ? 'subscription_renewed' : 'subscription_cancelled';
      const { error: emailError } = await supabaseClient.functions.invoke('send-subscription-email', {
        body: {
          to: user.email,
          eventType: emailEventType,
          data: {
            reason: reason || undefined,
          },
        },
      });
      if (emailError) {
        console.error('Failed to send email notification:', emailError);
      }
    } catch (emailErr) {
      console.error('Error sending email:', emailErr);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: data.message,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in manage-paystack-subscription:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
