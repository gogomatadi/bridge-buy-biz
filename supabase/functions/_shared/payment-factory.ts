import { PaymentProvider } from './payment-service.ts';
import { PayPalProvider } from './paypal-provider.ts';

/**
 * Payment Provider Types
 * Add new providers here as they are implemented
 */
export type PaymentProviderType = 'paypal' | 'stripe' | 'flutterwave' | 'peach';

/**
 * Payment Factory
 * 
 * Creates and returns the appropriate payment provider based on configuration.
 * Supports multiple payment providers and can be extended easily.
 */
export class PaymentFactory {
  private static providers: Map<PaymentProviderType, PaymentProvider> = new Map();

  /**
   * Get a payment provider instance
   * 
   * @param providerType - The type of payment provider to use
   * @returns PaymentProvider instance
   */
  static getProvider(providerType?: PaymentProviderType): PaymentProvider {
    // Default to PayPal for now
    const type = providerType || this.getDefaultProvider();

    // Return cached instance if available
    if (this.providers.has(type)) {
      return this.providers.get(type)!;
    }

    // Create new instance based on type
    let provider: PaymentProvider;

    switch (type) {
      case 'paypal':
        provider = new PayPalProvider();
        break;
      
      // Add new providers here:
      // case 'stripe':
      //   provider = new StripeProvider();
      //   break;
      // 
      // case 'flutterwave':
      //   provider = new FlutterwaveProvider();
      //   break;

      default:
        throw new Error(`Unsupported payment provider: ${type}`);
    }

    // Cache the instance
    this.providers.set(type, provider);
    return provider;
  }

  /**
   * Get the default payment provider from environment
   */
  private static getDefaultProvider(): PaymentProviderType {
    const envProvider = Deno.env.get('DEFAULT_PAYMENT_PROVIDER');
    
    if (envProvider && this.isValidProvider(envProvider)) {
      return envProvider as PaymentProviderType;
    }

    // Default to PayPal
    return 'paypal';
  }

  /**
   * Check if a provider type is valid
   */
  private static isValidProvider(provider: string): boolean {
    return ['paypal', 'stripe', 'flutterwave'].includes(provider);
  }

  /**
   * Get all available providers
   */
  static getAvailableProviders(): PaymentProviderType[] {
    const providers: PaymentProviderType[] = [];

    // Check which providers are configured
    if (Deno.env.get('PAYPAL_CLIENT_ID')) {
      providers.push('paypal');
    }

    // Add checks for other providers:
    // if (Deno.env.get('STRIPE_SECRET_KEY')) {
    //   providers.push('stripe');
    // }

    return providers;
  }

  /**
   * Clear all cached provider instances
   * Useful for testing or when credentials change
   */
  static clearCache(): void {
    this.providers.clear();
  }
}
