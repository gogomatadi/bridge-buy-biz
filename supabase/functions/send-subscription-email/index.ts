import { Resend } from 'https://esm.sh/resend@3.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailRequest {
  to: string;
  subject: string;
  eventType: 'subscription_created' | 'subscription_cancelled' | 'subscription_renewed' | 
            'payment_failed' | 'payment_success' | 'renewal_reminder';
  data: {
    userName?: string;
    planName?: string;
    amount?: number;
    currency?: string;
    nextPaymentDate?: string;
    reason?: string;
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      throw new Error('Resend API key not configured');
    }

    const resend = new Resend(resendApiKey);
    const body: EmailRequest = await req.json();
    const { to, subject, eventType, data } = body;

    if (!to || !eventType) {
      throw new Error('Missing required fields: to, eventType');
    }

    const emailHtml = generateEmailHtml(eventType, data);

    console.log(`Sending ${eventType} email to ${to}`);

    const emailResponse = await resend.emails.send({
      from: 'Supplier Marketplace <onboarding@resend.dev>',
      to: [to],
      subject: subject || getDefaultSubject(eventType),
      html: emailHtml,
    });

    console.log('Email sent successfully:', emailResponse);

    return new Response(
      JSON.stringify({ success: true, emailId: emailResponse.data?.id }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error sending subscription email:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});

function getDefaultSubject(eventType: string): string {
  const subjects: Record<string, string> = {
    subscription_created: 'Welcome to Your Premium Subscription!',
    subscription_cancelled: 'Subscription Cancellation Confirmation',
    subscription_renewed: 'Your Subscription Has Been Renewed',
    payment_failed: 'Payment Failed - Action Required',
    payment_success: 'Payment Successful',
    renewal_reminder: 'Your Subscription Renewal is Coming Up',
  };
  return subjects[eventType] || 'Subscription Update';
}

function generateEmailHtml(eventType: string, data: any): string {
  // Get base URL for frontend links
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const baseUrl = supabaseUrl.replace(/\/rest\/v1$/, '');
  
  const baseStyles = `
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
      .content { background: white; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px; }
      .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
      .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      .amount { font-size: 24px; font-weight: bold; color: #667eea; }
      .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 6px; margin: 15px 0; }
    </style>
  `;

  switch (eventType) {
    case 'subscription_created':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to Premium!</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>Your premium subscription has been successfully activated!</p>
            <p><strong>Plan:</strong> ${data.planName || 'Premium'}</p>
            <p><strong>Amount:</strong> <span class="amount">${data.currency || 'R'}${data.amount || '0'}</span></p>
            ${data.nextPaymentDate ? `<p><strong>Next Payment:</strong> ${new Date(data.nextPaymentDate).toLocaleDateString()}</p>` : ''}
            <p>You now have access to all premium features including:</p>
            <ul>
              <li>✓ Unlimited product listings</li>
              <li>✓ Priority placement in search</li>
              <li>✓ Advanced analytics</li>
              <li>✓ Priority support</li>
            </ul>
            <a href="${baseUrl}/subscription-management" class="button">Manage Subscription</a>
          </div>
          <div class="footer">
            <p>Questions? Contact us at support@suppliermarketplace.com</p>
          </div>
        </div>
      `;

    case 'subscription_cancelled':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>Subscription Cancelled</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>Your subscription has been cancelled as requested.</p>
            ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ''}
            <p>Your premium features will remain active until the end of your current billing period.</p>
            <p>We're sorry to see you go! If you change your mind, you can reactivate your subscription anytime.</p>
            <a href="${baseUrl}/pricing" class="button">Reactivate Subscription</a>
          </div>
          <div class="footer">
            <p>We'd love your feedback: feedback@suppliermarketplace.com</p>
          </div>
        </div>
      `;

    case 'subscription_renewed':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>✅ Subscription Renewed</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>Great news! Your subscription has been successfully renewed.</p>
            <p><strong>Plan:</strong> ${data.planName || 'Premium'}</p>
            <p><strong>Amount Paid:</strong> <span class="amount">${data.currency || 'R'}${data.amount || '0'}</span></p>
            ${data.nextPaymentDate ? `<p><strong>Next Payment:</strong> ${new Date(data.nextPaymentDate).toLocaleDateString()}</p>` : ''}
            <p>Your premium features will continue without interruption.</p>
            <a href="${baseUrl}/subscription-management" class="button">View Subscription</a>
          </div>
          <div class="footer">
            <p>Thank you for being a valued member!</p>
          </div>
        </div>
      `;

    case 'payment_failed':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header" style="background: linear-gradient(135deg, #f44336 0%, #e91e63 100%);">
            <h1>⚠️ Payment Failed</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <div class="warning">
              <strong>Action Required:</strong> Your recent subscription payment could not be processed.
            </div>
            <p><strong>Amount:</strong> ${data.currency || 'R'}${data.amount || '0'}</p>
            <p>This could be due to:</p>
            <ul>
              <li>Insufficient funds</li>
              <li>Expired payment method</li>
              <li>Card restrictions</li>
            </ul>
            <p>Please update your payment method to avoid service interruption.</p>
            <a href="${baseUrl}/subscription-management" class="button">Update Payment Method</a>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">If payment is not received within 7 days, your subscription will be cancelled.</p>
          </div>
          <div class="footer">
            <p>Need help? Contact support@suppliermarketplace.com</p>
          </div>
        </div>
      `;

    case 'payment_success':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>💳 Payment Confirmed</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>Your payment has been successfully processed.</p>
            <p><strong>Amount:</strong> <span class="amount">${data.currency || 'R'}${data.amount || '0'}</span></p>
            <p>Thank you for your payment. A detailed invoice has been sent to your email.</p>
            <a href="${baseUrl}/invoices" class="button">View Invoice</a>
          </div>
          <div class="footer">
            <p>Questions about this payment? Contact us anytime.</p>
          </div>
        </div>
      `;

    case 'renewal_reminder':
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>🔔 Renewal Reminder</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>Your subscription will renew soon.</p>
            <p><strong>Renewal Date:</strong> ${data.nextPaymentDate ? new Date(data.nextPaymentDate).toLocaleDateString() : 'Soon'}</p>
            <p><strong>Amount:</strong> <span class="amount">${data.currency || 'R'}${data.amount || '0'}</span></p>
            <p>Your payment method will be automatically charged on the renewal date.</p>
            <a href="${baseUrl}/subscription-management" class="button">Manage Subscription</a>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">You can cancel anytime before the renewal date to avoid being charged.</p>
          </div>
          <div class="footer">
            <p>Manage your preferences anytime in your account settings.</p>
          </div>
        </div>
      `;

    default:
      return `
        ${baseStyles}
        <div class="container">
          <div class="header">
            <h1>Subscription Update</h1>
          </div>
          <div class="content">
            <p>Hi ${data.userName || 'there'},</p>
            <p>There has been an update to your subscription.</p>
            <a href="${baseUrl}/subscription-management" class="button">View Details</a>
          </div>
        </div>
      `;
  }
}
