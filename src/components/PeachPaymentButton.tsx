import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, TestTube } from "lucide-react";
import { useTestMode } from "@/contexts/TestModeContext";

interface PeachPaymentButtonProps {
  email: string;
  amount: number;
  planId?: string;
  planName?: string;
  billingCycle?: string;
  paymentType: 'subscription' | 'promotion' | 'bulk_order';
  supplierId?: string;
  metadata?: Record<string, any>;
  onSuccess?: () => void;
  onError?: () => void;
  children?: React.ReactNode;
}

export const PeachPaymentButton = ({
  email,
  amount,
  planId,
  planName,
  billingCycle,
  paymentType,
  supplierId,
  metadata,
  onSuccess,
  onError,
  children,
}: PeachPaymentButtonProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { isTestMode } = useTestMode();

  const handlePayment = async () => {
    setIsLoading(true);
    
    try {
      // Get current session to ensure we're authenticated
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        throw new Error('Please sign in to continue with payment');
      }

      console.log('Initializing Peach payment...', {
        testMode: isTestMode,
        amount,
        paymentType,
      });

      const { data, error } = await supabase.functions.invoke(
        'initialize-peach-payment',
        {
          body: {
            email,
            amount,
            planId,
            planName,
            billingCycle,
            paymentType,
            supplierId,
            metadata,
            testMode: isTestMode,
          },
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      console.log('Payment initialization response:', data);

      if (error) {
        console.error('Payment initialization error:', error);
        throw error;
      }

      if (!data?.success || !data?.data?.checkoutId) {
        throw new Error(data?.error || 'Failed to initialize payment');
      }

      console.log('Peach checkout created:', data.data.checkoutId);

      // Store checkout ID for later use
      sessionStorage.setItem('peach_checkout_id', data.data.checkoutId);

      toast({
        title: "Redirecting...",
        description: "Opening Peach Payment checkout",
      });

      // Redirect to Peach checkout page
      window.location.href = data.data.authorization_url;
    } catch (error) {
      console.error('Payment initialization error:', error);
      toast({
        title: "Payment Error",
        description: error.message || "Failed to initialize payment. Please try again.",
        variant: "destructive",
      });
      onError?.();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {isTestMode && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-3 text-sm">
          <div className="flex items-start gap-2">
            <TestTube className="h-4 w-4 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-amber-900 dark:text-amber-300">Test Mode</p>
              <p className="text-amber-800 dark:text-amber-400 text-xs mt-1">
                Use test card: <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">4200 0000 0000 0000</code>
              </p>
              <p className="text-amber-800 dark:text-amber-400 text-xs">
                CVV: <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">123</code>
              </p>
            </div>
          </div>
        </div>
      )}
      <Button
        onClick={handlePayment}
        disabled={isLoading}
        className="w-full"
        variant="default"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            {isTestMode && <TestTube className="mr-2 h-4 w-4" />}
            {children || 'Pay with Peach Payments'}
          </>
        )}
      </Button>
    </div>
  );
};