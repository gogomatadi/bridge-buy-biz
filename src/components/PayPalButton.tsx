import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from './ui/button';
import { Loader2 } from 'lucide-react';

interface PayPalButtonProps {
  type: 'promotion' | 'subscription';
  promotionData?: {
    promotionType: string;
    duration: number;
  };
  subscriptionData?: {
    planId: string;
    billingCycle: 'monthly' | 'annual';
  };
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

const PayPalButton = ({ type, promotionData, subscriptionData, onSuccess, onError }: PayPalButtonProps) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handlePayment = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('You must be logged in to make a payment');
      }

      if (type === 'promotion' && promotionData) {
        // Create PayPal order for promotion
        const { data, error } = await supabase.functions.invoke('create-paypal-order', {
          body: promotionData,
        });

        if (error) throw error;

        // Redirect to PayPal for approval
        if (data.approvalUrl) {
          window.location.href = data.approvalUrl;
        }
      } else if (type === 'subscription' && subscriptionData) {
        // Create PayPal subscription
        const { data, error } = await supabase.functions.invoke('create-paypal-subscription', {
          body: subscriptionData,
        });

        if (error) throw error;

        // Redirect to PayPal for approval
        if (data.approvalUrl) {
          window.location.href = data.approvalUrl;
        }
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Failed',
        description: error.message || 'Failed to initiate payment',
        variant: 'destructive',
      });
      onError?.(error);
    } finally {
      setLoading(false);
    }
  };

  // Handle return from PayPal
  useEffect(() => {
    const handlePayPalReturn = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const success = urlParams.get('success');
      const cancelled = urlParams.get('cancelled');
      const token = urlParams.get('token');
      // PayPal returns subscription_id in the URL after approval
      const subscriptionId = urlParams.get('subscription_id') || urlParams.get('ba_token');
      const urlType = urlParams.get('type');

      console.log('PayPal return detected', { success, cancelled, token, subscriptionId, urlType, currentType: type });

      if (cancelled) {
        toast({
          title: 'Payment Cancelled',
          description: 'You cancelled the payment',
          variant: 'destructive',
        });
        // Clear URL parameters
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }

      if (success && token && (type === 'promotion' || urlType === 'promotion')) {
        // Capture the order
        try {
          const { data, error } = await supabase.functions.invoke('capture-paypal-order', {
            body: { orderId: token },
          });

          if (error) throw error;

          toast({
            title: 'Payment Successful',
            description: 'Your promotion has been activated',
          });
          
          // Clear URL parameters
          window.history.replaceState({}, '', window.location.pathname);
          onSuccess?.();
        } catch (error: any) {
          console.error('Capture error:', error);
          toast({
            title: 'Payment Failed',
            description: error.message || 'Failed to complete payment',
            variant: 'destructive',
          });
        }
      }

      if (success && subscriptionId && (type === 'subscription' || urlType === 'subscription')) {
        // Activate the subscription
        try {
          console.log('Activating subscription', subscriptionId);
          const { data, error } = await supabase.functions.invoke('activate-paypal-subscription', {
            body: { subscriptionId },
          });

          if (error) {
            console.error('Activation error from function:', error);
            throw error;
          }

          console.log('Subscription activated successfully', data);

          toast({
            title: 'Subscription Activated',
            description: 'Your subscription has been activated successfully',
          });
          
          // Clear URL parameters
          window.history.replaceState({}, '', window.location.pathname);
          onSuccess?.();
        } catch (error: any) {
          console.error('Activation error:', error);
          toast({
            title: 'Activation Failed',
            description: error.message || 'Failed to activate subscription',
            variant: 'destructive',
          });
        }
      }
    };

    handlePayPalReturn();
  }, [type, onSuccess, toast]);

  return (
    <Button
      onClick={handlePayment}
      disabled={loading}
      className="w-full bg-[#0070ba] hover:bg-[#005ea6] text-white"
    >
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.254-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506c-.41 0-.759-.3-.824-.705l-2.103-13.33a.641.641 0 0 1 .633-.74h5.606c.524 0 .968-.382 1.05-.9l.894-5.662C12.17.382 12.614 0 13.138 0h.36c2.57 0 4.578.543 5.69 1.81.56.636.897 1.405 1.034 2.34z"/>
          </svg>
          Pay with PayPal
        </>
      )}
    </Button>
  );
};

export default PayPalButton;
