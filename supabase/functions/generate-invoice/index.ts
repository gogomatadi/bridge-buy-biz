import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';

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

    const {
      invoiceType,
      relatedId,
      amount,
      currency = 'USD',
      taxRate = 0,
      paymentProvider,
      paymentId,
      supplierId,
    } = await req.json();

    // Get user profile for billing info
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Calculate tax and total
    const taxAmount = amount * (taxRate / 100);
    const totalAmount = amount + taxAmount;

    // Generate invoice number
    const { data: invoiceNumberData, error: invoiceNumberError } = await supabase
      .rpc('generate_invoice_number');

    if (invoiceNumberError) {
      throw new Error('Failed to generate invoice number');
    }

    const invoiceNumber = invoiceNumberData as string;

    // Get billing details based on user type
    let billingName = user.email || '';
    let billingEmail = user.email || '';
    let billingAddress = '';

    if (profile) {
      billingName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
    }

    // Create invoice data
    const invoiceData = {
      items: [{
        description: getInvoiceDescription(invoiceType),
        quantity: 1,
        unitPrice: amount,
        total: amount,
      }],
      taxRate,
      notes: `Payment processed via ${paymentProvider}`,
    };

    // Create invoice record
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert({
        user_id: user.id,
        supplier_id: supplierId || null,
        invoice_number: invoiceNumber,
        invoice_type: invoiceType,
        related_id: relatedId,
        amount,
        currency,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        status: 'paid',
        payment_provider: paymentProvider,
        payment_id: paymentId,
        payment_date: new Date().toISOString(),
        billing_name: billingName,
        billing_email: billingEmail,
        billing_address: billingAddress,
        invoice_data: invoiceData,
      })
      .select()
      .single();

    if (invoiceError) {
      console.error('Error creating invoice:', invoiceError);
      throw new Error('Failed to create invoice');
    }

    // Update revenue analytics
    await supabase.rpc('update_revenue_analytics', {
      p_date: new Date().toISOString().split('T')[0],
      p_amount: totalAmount,
      p_type: invoiceType,
      p_currency: currency,
    });

    // Create payment notification
    await supabase
      .from('payment_notifications')
      .insert({
        user_id: user.id,
        notification_type: 'payment_success',
        title: 'Payment Successful',
        message: `Your payment of ${currency} ${totalAmount.toFixed(2)} was processed successfully. Invoice: ${invoiceNumber}`,
        related_invoice_id: invoice.id,
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        invoice,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in generate-invoice:', error);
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

function getInvoiceDescription(type: string): string {
  switch (type) {
    case 'promotion':
      return 'Sponsored Promotion';
    case 'subscription':
      return 'Subscription Plan';
    case 'bulk_order':
      return 'Bulk Order';
    default:
      return 'Service Payment';
  }
}
