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

    const { orderId } = await req.json();

    // Get payment provider (defaults to PayPal)
    const paymentProvider = PaymentFactory.getProvider();

    // Capture the order
    const captureResponse = await paymentProvider.captureOrder(orderId);

    if (captureResponse.status !== 'completed') {
      throw new Error('Payment capture failed');
    }

    // Extract metadata
    const { supplier_id, promotion_type, duration } = captureResponse.metadata;

    // Create promotion record
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + duration);

    const { data: promotion, error: promotionError } = await supabase
      .from('promotions')
      .insert({
        supplier_id,
        promotion_type,
        price_paid: captureResponse.amount,
        start_date: new Date().toISOString(),
        end_date: endDate.toISOString(),
        is_active: true,
      })
      .select()
      .single();

    if (promotionError) {
      console.error('Error creating promotion:', promotionError);
      throw new Error('Failed to create promotion');
    }

    // Generate invoice
    await supabase.functions.invoke('generate-invoice', {
      body: {
        invoiceType: 'promotion',
        relatedId: promotion.id,
        amount: captureResponse.amount,
        currency: captureResponse.currency,
        taxRate: 0,
        paymentProvider: paymentProvider.name,
        paymentId: captureResponse.orderId,
        supplierId: supplier_id,
      },
    });

    return new Response(
      JSON.stringify({ 
        success: true,
        promotion,
        paymentOrderId: captureResponse.orderId,
        provider: paymentProvider.name,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in capture-paypal-order:', error);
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
