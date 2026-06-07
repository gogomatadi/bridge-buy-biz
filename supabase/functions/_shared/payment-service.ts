/**
 * Abstract Payment Service Interface
 * 
 * This interface defines the contract that all payment providers must implement.
 * Supports both one-time payments and recurring subscriptions.
 */

export interface PaymentProvider {
  name: string;
  
  // One-time payment methods
  createOrder(params: CreateOrderParams): Promise<CreateOrderResponse>;
  captureOrder(orderId: string): Promise<CaptureOrderResponse>;
  
  // Subscription methods
  createSubscription(params: CreateSubscriptionParams): Promise<CreateSubscriptionResponse>;
  getSubscription(subscriptionId: string): Promise<GetSubscriptionResponse>;
  cancelSubscription(subscriptionId: string): Promise<CancelSubscriptionResponse>;
}

// One-time payment types
export interface CreateOrderParams {
  amount: number;
  currency: string;
  description: string;
  metadata: Record<string, any>;
  returnUrl: string;
  cancelUrl: string;
}

export interface CreateOrderResponse {
  orderId: string;
  approvalUrl: string;
  status: 'created' | 'approved' | 'completed';
}

export interface CaptureOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  status: 'completed' | 'failed';
  metadata: Record<string, any>;
}

// Subscription types
export interface CreateSubscriptionParams {
  planId: string;
  planName: string;
  amount: number;
  currency: string;
  interval: 'monthly' | 'annual';
  metadata: Record<string, any>;
  returnUrl: string;
  cancelUrl: string;
}

export interface CreateSubscriptionResponse {
  subscriptionId: string;
  approvalUrl: string;
  status: 'created' | 'approved' | 'active';
}

export interface GetSubscriptionResponse {
  subscriptionId: string;
  status: 'active' | 'cancelled' | 'expired' | 'suspended';
  metadata: Record<string, any>;
  startDate: string;
  nextBillingDate?: string;
}

export interface CancelSubscriptionResponse {
  subscriptionId: string;
  status: 'cancelled';
}

/**
 * Payment Service Error
 */
export class PaymentServiceError extends Error {
  constructor(
    message: string,
    public provider: string,
    public code?: string,
    public originalError?: any
  ) {
    super(message);
    this.name = 'PaymentServiceError';
  }
}
