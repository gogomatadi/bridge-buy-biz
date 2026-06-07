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

/**
 * Peach Payment Provider
 * 
 * Implementation of the PaymentProvider interface for Peach Payments.
 * Supports both one-time payments and recurring subscriptions.
 * 
 * Documentation: https://developer.peachpayments.com/
 */
export class PeachPaymentProvider implements PaymentProvider {
  name = 'peach';
  private apiUrl: string;
  private entityId: string;
  private accessToken: string;
  private mode: string;

  constructor() {
    this.mode = Deno.env.get('PEACH_MODE') || 'test';
    this.entityId = Deno.env.get('PEACH_ENTITY_ID') || '';
    this.accessToken = Deno.env.get('PEACH_ACCESS_TOKEN') || '';
    
    // Set API URL based on mode
    this.apiUrl = this.mode === 'live' 
      ? 'https://oppwa.com/v1' 
      : 'https://test.oppwa.com/v1';

    if (!this.entityId || !this.accessToken) {
      console.warn('Peach Payment credentials not configured');
    }
  }

  /**
   * Create a one-time payment checkout
   */
  async createOrder(params: CreateOrderParams): Promise<CreateOrderResponse> {
    try {
      console.log('Creating Peach payment checkout:', params);

      // Prepare checkout creation request
      const checkoutData = new URLSearchParams({
        entityId: this.entityId,
        amount: params.amount.toFixed(2),
        currency: params.currency,
        paymentType: 'DB', // Debit transaction
        'customer.email': params.metadata.email || '',
        merchantTransactionId: params.metadata.reference || crypto.randomUUID(),
        'customParameters[returnUrl]': params.returnUrl,
        'customParameters[cancelUrl]': params.cancelUrl,
        'customParameters[description]': params.description,
      });

      const response = await fetch(`${this.apiUrl}/checkouts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: checkoutData.toString(),
      });

      const result = await response.json();
      console.log('Peach checkout response:', result);

      if (!response.ok || result.result?.code !== '000.200.100') {
        throw new PaymentServiceError(
          result.result?.description || 'Failed to create checkout',
          this.name,
          result.result?.code,
          result
        );
      }

      return {
        orderId: result.id,
        approvalUrl: `${params.returnUrl}?checkoutId=${result.id}`,
        status: 'created',
      };
    } catch (error) {
      console.error('Peach createOrder error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create order';
      throw new PaymentServiceError(
        errorMessage,
        this.name,
        undefined,
        error
      );
    }
  }

  /**
   * Capture/verify a payment after checkout
   */
  async captureOrder(checkoutId: string): Promise<CaptureOrderResponse> {
    try {
      console.log('Capturing Peach payment:', checkoutId);

      const response = await fetch(
        `${this.apiUrl}/checkouts/${checkoutId}/payment?entityId=${this.entityId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        }
      );

      const result = await response.json();
      console.log('Peach payment status:', result);

      if (!response.ok) {
        throw new PaymentServiceError(
          'Failed to get payment status',
          this.name,
          result.result?.code,
          result
        );
      }

      // Success codes: 000.000.000, 000.100.110, 000.100.111, 000.100.112
      const successPattern = /^(000\.000\.|000\.100\.1)/;
      const isSuccess = successPattern.test(result.result?.code || '');

      return {
        orderId: result.id,
        amount: parseFloat(result.amount),
        currency: result.currency,
        status: isSuccess ? 'completed' : 'failed',
        metadata: {
          paymentBrand: result.paymentBrand,
          paymentType: result.paymentType,
          descriptor: result.descriptor,
          resultCode: result.result?.code,
          resultDescription: result.result?.description,
        },
      };
    } catch (error) {
      console.error('Peach captureOrder error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to capture order';
      throw new PaymentServiceError(
        errorMessage,
        this.name,
        undefined,
        error
      );
    }
  }

  /**
   * Create a recurring subscription
   */
  async createSubscription(params: CreateSubscriptionParams): Promise<CreateSubscriptionResponse> {
    try {
      console.log('Creating Peach subscription:', params);

      // Create initial registration for recurring payments
      const registrationData = new URLSearchParams({
        entityId: this.entityId,
        amount: params.amount.toFixed(2),
        currency: params.currency,
        paymentType: 'PA', // Pre-authorization for registration
        createRegistration: 'true',
        recurringType: 'REPEATED',
        'customer.email': params.metadata.email || '',
        merchantTransactionId: params.metadata.reference || crypto.randomUUID(),
        'customParameters[returnUrl]': params.returnUrl,
        'customParameters[cancelUrl]': params.cancelUrl,
        'customParameters[planId]': params.planId,
        'customParameters[planName]': params.planName,
        'customParameters[interval]': params.interval,
      });

      const response = await fetch(`${this.apiUrl}/checkouts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: registrationData.toString(),
      });

      const result = await response.json();
      console.log('Peach subscription response:', result);

      if (!response.ok || result.result?.code !== '000.200.100') {
        throw new PaymentServiceError(
          result.result?.description || 'Failed to create subscription',
          this.name,
          result.result?.code,
          result
        );
      }

      return {
        subscriptionId: result.id,
        approvalUrl: `${params.returnUrl}?checkoutId=${result.id}`,
        status: 'created',
      };
    } catch (error) {
      console.error('Peach createSubscription error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create subscription';
      throw new PaymentServiceError(
        errorMessage,
        this.name,
        undefined,
        error
      );
    }
  }

  /**
   * Get subscription details
   */
  async getSubscription(registrationId: string): Promise<GetSubscriptionResponse> {
    try {
      console.log('Getting Peach subscription:', registrationId);

      const response = await fetch(
        `${this.apiUrl}/registrations/${registrationId}?entityId=${this.entityId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        }
      );

      const result = await response.json();
      console.log('Peach subscription details:', result);

      if (!response.ok) {
        throw new PaymentServiceError(
          'Failed to get subscription',
          this.name,
          result.result?.code,
          result
        );
      }

      return {
        subscriptionId: result.id,
        status: 'active', // Peach doesn't have explicit subscription status
        metadata: result,
        startDate: result.timestamp || new Date().toISOString(),
      };
    } catch (error) {
      console.error('Peach getSubscription error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to get subscription';
      throw new PaymentServiceError(
        errorMessage,
        this.name,
        undefined,
        error
      );
    }
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(registrationId: string): Promise<CancelSubscriptionResponse> {
    try {
      console.log('Cancelling Peach subscription:', registrationId);

      const response = await fetch(
        `${this.apiUrl}/registrations/${registrationId}?entityId=${this.entityId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        }
      );

      const result = await response.json();
      console.log('Peach cancellation response:', result);

      if (!response.ok || result.result?.code !== '000.100.110') {
        throw new PaymentServiceError(
          result.result?.description || 'Failed to cancel subscription',
          this.name,
          result.result?.code,
          result
        );
      }

      return {
        subscriptionId: registrationId,
        status: 'cancelled',
      };
    } catch (error) {
      console.error('Peach cancelSubscription error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to cancel subscription';
      throw new PaymentServiceError(
        errorMessage,
        this.name,
        undefined,
        error
      );
    }
  }
}