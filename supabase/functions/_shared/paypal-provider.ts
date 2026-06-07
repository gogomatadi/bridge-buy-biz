import {
  PaymentProvider,
  CreateOrderParams,
  CreateOrderResponse,
  CaptureOrderResponse,
  CreateSubscriptionParams,
  CreateSubscriptionResponse,
  GetSubscriptionResponse,
  CancelSubscriptionResponse,
  PaymentServiceError,
} from './payment-service.ts';

const PAYPAL_API = Deno.env.get('PAYPAL_MODE') === 'live' 
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

export class PayPalProvider implements PaymentProvider {
  name = 'PayPal';
  private accessToken?: string;
  private tokenExpiry?: number;

  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid (redeployed to pick up updated secrets)
    if (this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const clientId = Deno.env.get('PAYPAL_CLIENT_ID');
    const clientSecret = Deno.env.get('PAYPAL_CLIENT_SECRET');
    
    // Enhanced debugging for credentials
    console.log('PayPal credentials check:', {
      hasClientId: !!clientId,
      hasClientSecret: !!clientSecret,
      clientIdLength: clientId?.length || 0,
      clientSecretLength: clientSecret?.length || 0,
      mode: Deno.env.get('PAYPAL_MODE') || 'sandbox'
    });
    
    if (!clientId || !clientSecret) {
      const missingCreds = [];
      if (!clientId) missingCreds.push('PAYPAL_CLIENT_ID');
      if (!clientSecret) missingCreds.push('PAYPAL_CLIENT_SECRET');
      
      console.error('Missing PayPal credentials:', missingCreds.join(', '));
      throw new PaymentServiceError(
        `PayPal credentials not configured. Missing: ${missingCreds.join(', ')}`,
        'PayPal',
        'MISSING_CREDENTIALS'
      );
    }

    const auth = btoa(`${clientId}:${clientSecret}`);
    
    try {
      const response = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });
      
      if (!response.ok) {
        const text = await response.text();
        console.error('PayPal OAuth failed', { status: response.status, body: text, mode: Deno.env.get('PAYPAL_MODE') || 'sandbox' });
        throw new Error(`Failed to get access token: ${response.status} ${text}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      // Set expiry to 5 minutes before actual expiry for safety
      this.tokenExpiry = Date.now() + ((data.expires_in - 300) * 1000);
      
      return this.accessToken!;
    } catch (error) {
      throw new PaymentServiceError(
        'Failed to authenticate with PayPal',
        'PayPal',
        'AUTH_FAILED',
        error
      );
    }
  }

  async createOrder(params: CreateOrderParams): Promise<CreateOrderResponse> {
    const accessToken = await this.getAccessToken();

    try {
      const response = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{
            description: params.description,
            amount: {
              currency_code: params.currency,
              value: params.amount.toFixed(2),
            },
            custom_id: JSON.stringify(params.metadata),
          }],
          application_context: {
            brand_name: 'Supplier Marketplace',
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new PaymentServiceError(
          data.message || 'Failed to create order',
          'PayPal',
          data.name,
          data
        );
      }

      return {
        orderId: data.id,
        approvalUrl: data.links.find((link: any) => link.rel === 'approve')?.href || '',
        status: 'created',
      };
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      
      throw new PaymentServiceError(
        'Failed to create PayPal order',
        'PayPal',
        'ORDER_CREATE_FAILED',
        error
      );
    }
  }

  async captureOrder(orderId: string): Promise<CaptureOrderResponse> {
    const accessToken = await this.getAccessToken();

    try {
      const response = await fetch(`${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new PaymentServiceError(
          data.message || 'Failed to capture order',
          'PayPal',
          data.name,
          data
        );
      }

      const capture = data.purchase_units[0].payments.captures[0];
      const metadata = JSON.parse(data.purchase_units[0].custom_id || '{}');

      return {
        orderId: data.id,
        amount: parseFloat(capture.amount.value),
        currency: capture.amount.currency_code,
        status: 'completed',
        metadata,
      };
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      
      throw new PaymentServiceError(
        'Failed to capture PayPal order',
        'PayPal',
        'ORDER_CAPTURE_FAILED',
        error
      );
    }
  }

  async createSubscription(params: CreateSubscriptionParams): Promise<CreateSubscriptionResponse> {
    const accessToken = await this.getAccessToken();

    const buildCustomId = () => {
      const supplier = params.metadata?.supplier_id ?? '';
      const plan = params.metadata?.plan_id ?? '';
      const cycle = params.metadata?.billing_cycle ?? '';
      // Compact custom id to fit PayPal 127 char limit
      let s = `${supplier}|${plan}|${cycle}`;
      if (s.length > 120) s = s.slice(0, 120);
      return s;
    };

    const attemptCreate = async (planId: string) => {
      return fetch(`${PAYPAL_API}/v1/billing/subscriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: planId,
          custom_id: buildCustomId(),
          application_context: {
            brand_name: 'Supplier Marketplace',
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
            user_action: 'SUBSCRIBE_NOW',
          },
        }),
      });
    };

    try {
      // Derive an initial, deterministic plan id; if it doesn't exist, we'll create it
      let planId = `${params.planId}_${params.interval}`;

      let subscriptionResponse = await attemptCreate(planId);
      let subscriptionData = await subscriptionResponse.json();

      if (!subscriptionResponse.ok) {
        // Create a plan and retry (covers INVALID_RESOURCE_ID, INVALID_REQUEST, etc.)
        planId = await this.createPlan(params);
        const retryResponse = await attemptCreate(planId);
        subscriptionData = await retryResponse.json();

        if (!retryResponse.ok) {
          throw new PaymentServiceError(
            subscriptionData.message || 'Failed to create subscription',
            'PayPal',
            subscriptionData.name,
            subscriptionData
          );
        }
        subscriptionResponse = retryResponse;
      }

      return {
        subscriptionId: subscriptionData.id,
        approvalUrl: subscriptionData.links.find((link: any) => link.rel === 'approve')?.href || '',
        status: 'created',
      };
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      
      throw new PaymentServiceError(
        'Failed to create PayPal subscription',
        'PayPal',
        'SUBSCRIPTION_CREATE_FAILED',
        error
      );
    }
  }

  private async ensureProduct(): Promise<string> {
    const accessToken = await this.getAccessToken();

    try {
      // Try to create a product for subscriptions (safe for sandbox; duplicates will be ignored below)
      const createRes = await fetch(`${PAYPAL_API}/v1/catalogs/products`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Supplier Marketplace',
          description: 'Marketplace subscriptions for suppliers',
          type: 'SERVICE',
          category: 'SOFTWARE',
        }),
      });

      const createData = await createRes.json();
      if (createRes.ok && createData?.id) {
        return createData.id;
      }

      // If creation failed (e.g., product already exists), list and find by name
      const listRes = await fetch(`${PAYPAL_API}/v1/catalogs/products?page_size=50`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      const listData = await listRes.json();

      if (listRes.ok && Array.isArray(listData.products)) {
        const existing = listData.products.find((p: any) => p.name === 'Supplier Marketplace');
        if (existing?.id) return existing.id;
      }

      throw new PaymentServiceError(
        'Failed to ensure PayPal product',
        'PayPal',
        'PRODUCT_CREATE_FAILED',
        { create: createData, list: listData }
      );
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      throw new PaymentServiceError(
        'Failed to ensure PayPal product',
        'PayPal',
        'PRODUCT_CREATE_FAILED',
        error
      );
    }
  }

  private async createPlan(params: CreateSubscriptionParams): Promise<string> {
    const accessToken = await this.getAccessToken();

    const productId = await this.ensureProduct();

    const response = await fetch(`${PAYPAL_API}/v1/billing/plans`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product_id: productId,
        name: `${params.planName} - ${params.interval}`,
        description: `${params.planName} subscription plan - ${params.interval} billing`,
        billing_cycles: [{
          frequency: {
            interval_unit: params.interval === 'monthly' ? 'MONTH' : 'YEAR',
            interval_count: 1,
          },
          tenure_type: 'REGULAR',
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: {
            fixed_price: {
              value: params.amount.toFixed(2),
              currency_code: params.currency,
            },
          },
        }],
        payment_preferences: {
          auto_bill_outstanding: true,
          payment_failure_threshold: 3,
        },
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new PaymentServiceError(
        data.message || 'Failed to create plan',
        'PayPal',
        data.name,
        data
      );
    }

    return data.id;
  }

  async getSubscription(subscriptionId: string): Promise<GetSubscriptionResponse> {
    const accessToken = await this.getAccessToken();

    try {
      const response = await fetch(`${PAYPAL_API}/v1/billing/subscriptions/${subscriptionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new PaymentServiceError(
          data.message || 'Failed to get subscription',
          'PayPal',
          data.name,
          data
        );
      }

      let metadata: Record<string, any> = {};
      if (data.custom_id) {
        try {
          metadata = JSON.parse(data.custom_id);
        } catch {
          const parts = String(data.custom_id).split('|');
          metadata = {
            supplier_id: parts[0] || undefined,
            plan_id: parts[1] || undefined,
            billing_cycle: parts[2] || undefined,
          };
        }
      }

      return {
        subscriptionId: data.id,
        status: data.status.toLowerCase(),
        metadata,
        startDate: data.start_time,
        nextBillingDate: data.billing_info?.next_billing_time,
      };
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      
      throw new PaymentServiceError(
        'Failed to get PayPal subscription',
        'PayPal',
        'SUBSCRIPTION_GET_FAILED',
        error
      );
    }
  }

  async cancelSubscription(subscriptionId: string): Promise<CancelSubscriptionResponse> {
    const accessToken = await this.getAccessToken();

    try {
      const response = await fetch(`${PAYPAL_API}/v1/billing/subscriptions/${subscriptionId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: 'Customer requested cancellation',
        }),
      });

      if (!response.ok && response.status !== 204) {
        const data = await response.json();
        throw new PaymentServiceError(
          data.message || 'Failed to cancel subscription',
          'PayPal',
          data.name,
          data
        );
      }

      return {
        subscriptionId,
        status: 'cancelled',
      };
    } catch (error) {
      if (error instanceof PaymentServiceError) throw error;
      
      throw new PaymentServiceError(
        'Failed to cancel PayPal subscription',
        'PayPal',
        'SUBSCRIPTION_CANCEL_FAILED',
        error
      );
    }
  }
}
