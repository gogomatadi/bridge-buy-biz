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

    // Parse query parameters
    const url = new URL(req.url);
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const currency = url.searchParams.get('currency') || 'USD';
    const supplierId = url.searchParams.get('supplierId');

    // If supplierId is provided, get supplier-specific analytics
    if (supplierId) {
      // Verify user owns this supplier
      const { data: supplier, error: supplierError } = await supabase
        .from('supplier_profiles')
        .select('id')
        .eq('id', supplierId)
        .eq('user_id', user.id)
        .single();

      if (supplierError || !supplier) {
        throw new Error('Unauthorized to view this supplier analytics');
      }

      // Get supplier invoices
      let query = supabase
        .from('invoices')
        .select('*')
        .eq('supplier_id', supplierId)
        .eq('currency', currency)
        .eq('status', 'paid')
        .order('payment_date', { ascending: false });

      if (startDate) {
        query = query.gte('payment_date', startDate);
      }
      if (endDate) {
        query = query.lte('payment_date', endDate);
      }

      const { data: invoices, error: invoicesError } = await query;

      if (invoicesError) {
        throw new Error('Failed to fetch invoices');
      }

      // Calculate totals
      const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total_amount), 0);
      const promotionRevenue = invoices
        .filter(inv => inv.invoice_type === 'promotion')
        .reduce((sum, inv) => sum + Number(inv.total_amount), 0);
      const subscriptionRevenue = invoices
        .filter(inv => inv.invoice_type === 'subscription')
        .reduce((sum, inv) => sum + Number(inv.total_amount), 0);

      // Get subscription count
      const { data: activeSubscriptions, error: subsError } = await supabase
        .from('user_subscriptions')
        .select('id')
        .eq('supplier_id', supplierId)
        .eq('status', 'active');

      return new Response(
        JSON.stringify({
          totalRevenue,
          promotionRevenue,
          subscriptionRevenue,
          transactionCount: invoices.length,
          activeSubscriptions: activeSubscriptions?.length || 0,
          currency,
          invoices,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Platform-wide analytics (admin only)
    let query = supabase
      .from('revenue_analytics')
      .select('*')
      .eq('currency', currency)
      .order('date', { ascending: false });

    if (startDate) {
      query = query.gte('date', startDate);
    }
    if (endDate) {
      query = query.lte('date', endDate);
    }

    const { data: analytics, error: analyticsError } = await query;

    if (analyticsError) {
      throw new Error('Failed to fetch analytics');
    }

    // Calculate totals
    const totals = analytics.reduce((acc, day) => ({
      totalRevenue: acc.totalRevenue + Number(day.total_revenue),
      promotionRevenue: acc.promotionRevenue + Number(day.promotion_revenue),
      subscriptionRevenue: acc.subscriptionRevenue + Number(day.subscription_revenue),
      bulkOrderRevenue: acc.bulkOrderRevenue + Number(day.bulk_order_revenue),
      transactionCount: acc.transactionCount + day.transaction_count,
    }), {
      totalRevenue: 0,
      promotionRevenue: 0,
      subscriptionRevenue: 0,
      bulkOrderRevenue: 0,
      transactionCount: 0,
    });

    return new Response(
      JSON.stringify({
        ...totals,
        currency,
        dailyAnalytics: analytics,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in get-revenue-analytics:', error);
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
