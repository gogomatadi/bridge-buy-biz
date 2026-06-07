# Payment Provider Integration Guide

This document explains how the payment system is architected and how to add new payment providers.

## Architecture Overview

The payment system uses a **Provider Pattern** with the following components:

1. **`payment-service.ts`** - Abstract interface defining the contract all providers must implement
2. **`paypal-provider.ts`** - PayPal implementation of the payment interface
3. **`payment-factory.ts`** - Factory class that creates and manages provider instances

### Benefits of This Architecture

- ✅ **Easy to add new providers** - Just implement the interface
- ✅ **Consistent API** - All providers use the same methods
- ✅ **Provider independence** - Edge functions don't know which provider they're using
- ✅ **Easy testing** - Can mock providers for testing
- ✅ **Runtime provider selection** - Can switch providers via environment variables

## Current Providers

### PayPal
- **Status**: ✅ Fully Implemented
- **Supports**: One-time payments, Recurring subscriptions
- **Credentials**: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`
- **Mode**: Controlled via `PAYPAL_MODE` (sandbox/live)

## How to Add a New Payment Provider

### Step 1: Create Provider Implementation

Create a new file in `supabase/functions/_shared/` (e.g., `stripe-provider.ts`):

```typescript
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

export class StripeProvider implements PaymentProvider {
  name = 'Stripe';

  async createOrder(params: CreateOrderParams): Promise<CreateOrderResponse> {
    // Implement Stripe payment intent creation
    // Map the generic params to Stripe-specific format
  }

  async captureOrder(orderId: string): Promise<CaptureOrderResponse> {
    // Implement Stripe payment intent confirmation
  }

  async createSubscription(params: CreateSubscriptionParams): Promise<CreateSubscriptionResponse> {
    // Implement Stripe subscription creation
  }

  async getSubscription(subscriptionId: string): Promise<GetSubscriptionResponse> {
    // Implement Stripe subscription retrieval
  }

  async cancelSubscription(subscriptionId: string): Promise<CancelSubscriptionResponse> {
    // Implement Stripe subscription cancellation
  }
}
```

### Step 2: Register Provider in Factory

Update `payment-factory.ts`:

```typescript
// Add to PaymentProviderType
export type PaymentProviderType = 'paypal' | 'stripe' | 'flutterwave';

// Import your provider
import { StripeProvider } from './stripe-provider.ts';

// Add case in getProvider()
switch (type) {
  case 'paypal':
    provider = new PayPalProvider();
    break;
  
  case 'stripe':
    provider = new StripeProvider();
    break;
  
  // ... other cases
}

// Update getAvailableProviders()
if (Deno.env.get('STRIPE_SECRET_KEY')) {
  providers.push('stripe');
}
```

### Step 3: Add Environment Variables

Update your secrets:
```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Step 4: Test Your Provider

The existing edge functions will automatically work with your new provider!

```typescript
// In any edge function:
const provider = PaymentFactory.getProvider('stripe');
// or let it default:
const provider = PaymentFactory.getProvider();
```

## Payment Flow Architecture

### One-Time Payments (Promotions)

```mermaid
sequenceDiagram
    User->>Frontend: Select promotion
    Frontend->>create-order: POST promotion details
    create-order->>PaymentFactory: getProvider()
    PaymentFactory-->>create-order: PaymentProvider instance
    create-order->>Provider: createOrder()
    Provider->>Payment Gateway: Create order/intent
    Payment Gateway-->>Provider: Order ID & approval URL
    Provider-->>create-order: Order response
    create-order-->>Frontend: Order ID & URL
    Frontend->>Payment Gateway: Redirect to payment
    User->>Payment Gateway: Complete payment
    Payment Gateway->>Frontend: Redirect back with token
    Frontend->>capture-order: POST order ID
    capture-order->>Provider: captureOrder()
    Provider->>Payment Gateway: Capture payment
    Payment Gateway-->>Provider: Payment details
    Provider-->>capture-order: Capture response
    capture-order->>Database: Create promotion record
    capture-order-->>Frontend: Success
```

### Recurring Subscriptions

```mermaid
sequenceDiagram
    User->>Frontend: Select plan
    Frontend->>create-subscription: POST plan details
    create-subscription->>PaymentFactory: getProvider()
    PaymentFactory-->>create-subscription: PaymentProvider instance
    create-subscription->>Provider: createSubscription()
    Provider->>Payment Gateway: Create subscription
    Payment Gateway-->>Provider: Subscription ID & approval URL
    Provider-->>create-subscription: Subscription response
    create-subscription-->>Frontend: Subscription ID & URL
    Frontend->>Payment Gateway: Redirect to approval
    User->>Payment Gateway: Approve subscription
    Payment Gateway->>Frontend: Redirect back
    Frontend->>activate-subscription: POST subscription ID
    activate-subscription->>Provider: getSubscription()
    Provider->>Payment Gateway: Fetch subscription details
    Payment Gateway-->>Provider: Subscription data
    Provider-->>activate-subscription: Subscription response
    activate-subscription->>Database: Create subscription record
    activate-subscription->>Database: Upgrade supplier to premium
    activate-subscription-->>Frontend: Success
```

## Provider Interface Reference

### PaymentProvider Interface

```typescript
interface PaymentProvider {
  name: string;
  
  // One-time payments
  createOrder(params: CreateOrderParams): Promise<CreateOrderResponse>;
  captureOrder(orderId: string): Promise<CaptureOrderResponse>;
  
  // Subscriptions
  createSubscription(params: CreateSubscriptionParams): Promise<CreateSubscriptionResponse>;
  getSubscription(subscriptionId: string): Promise<GetSubscriptionResponse>;
  cancelSubscription(subscriptionId: string): Promise<CancelSubscriptionResponse>;
}
```

### Important Types

- **CreateOrderParams**: Amount, currency, description, metadata, return URLs
- **CreateOrderResponse**: Order ID, approval URL, status
- **CaptureOrderResponse**: Order ID, amount, currency, status, metadata
- **CreateSubscriptionParams**: Plan details, amount, interval, metadata, return URLs
- **CreateSubscriptionResponse**: Subscription ID, approval URL, status
- **GetSubscriptionResponse**: Subscription details, status, billing info
- **CancelSubscriptionResponse**: Cancellation confirmation

## Best Practices

### Error Handling

Always throw `PaymentServiceError` for consistency:

```typescript
throw new PaymentServiceError(
  'Human-readable error message',
  'ProviderName',
  'ERROR_CODE',
  originalError // optional
);
```

### Token Caching

Cache access tokens to reduce API calls:

```typescript
private accessToken?: string;
private tokenExpiry?: number;

private async getAccessToken(): Promise<string> {
  if (this.accessToken && Date.now() < this.tokenExpiry!) {
    return this.accessToken;
  }
  
  // Fetch new token...
}
```

### Metadata Handling

Always serialize metadata as JSON string:

```typescript
custom_id: JSON.stringify(params.metadata)
```

And deserialize when reading:

```typescript
const metadata = JSON.parse(data.custom_id || '{}');
```

## Environment Configuration

### Default Provider

Set the default provider via environment:

```bash
DEFAULT_PAYMENT_PROVIDER=stripe
```

If not set, defaults to PayPal.

### Provider-Specific Settings

Each provider should use its own environment variables:

```bash
# PayPal
PAYPAL_CLIENT_ID=xxx
PAYPAL_CLIENT_SECRET=xxx
PAYPAL_MODE=sandbox # or 'live'

# Stripe
STRIPE_SECRET_KEY=xxx
STRIPE_PUBLISHABLE_KEY=xxx
STRIPE_MODE=test # or 'live'

# Flutterwave
FLUTTERWAVE_SECRET_KEY=xxx
FLUTTERWAVE_PUBLIC_KEY=xxx
```

## Testing

### Test Your Provider

```typescript
// Create a test file
import { StripeProvider } from './stripe-provider.ts';

const provider = new StripeProvider();

// Test order creation
const order = await provider.createOrder({
  amount: 99.99,
  currency: 'USD',
  description: 'Test payment',
  metadata: { test: true },
  returnUrl: 'http://localhost/success',
  cancelUrl: 'http://localhost/cancel',
});

console.log('Order created:', order);
```

## Roadmap

### Planned Providers

- [ ] **Stripe** - Credit/debit cards, international payments
- [ ] **Flutterwave** - African payment methods
- [ ] **Razorpay** - Indian payment methods
- [ ] **PayStack** - African payment methods

### Future Enhancements

- [ ] Webhook handling for payment status updates
- [ ] Refund support
- [ ] Payment analytics
- [ ] Multiple currency support
- [ ] Payment method selection in UI
- [ ] Provider-specific optimizations

## Support

For questions or issues:
1. Check provider documentation (PayPal, Stripe, etc.)
2. Review the `payment-service.ts` interface
3. Look at `paypal-provider.ts` as a reference implementation
4. Test with sandbox/test credentials first

## Contributing

When adding a new provider:
1. Implement all methods in the `PaymentProvider` interface
2. Add comprehensive error handling
3. Update this documentation
4. Test thoroughly in sandbox mode
5. Add provider to the factory
6. Update environment variable documentation
