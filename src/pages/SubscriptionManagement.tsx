import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SubscriptionPlans from '@/components/SubscriptionPlans';
import { SubscriptionStatus } from '@/components/SubscriptionStatus';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PaystackButton } from '@/components/PaystackButton';
import { PeachPaymentButton } from '@/components/PeachPaymentButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useDefaultPaymentMethod } from '@/hooks/useDefaultPaymentMethod';

const SubscriptionManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { defaultProvider, enabledProviders, loading: loadingPaymentMethods } = useDefaultPaymentMethod();
  const [selectedPlan, setSelectedPlan] = useState<{ planId: string; planName: string; amount: number; billingCycle: 'monthly' | 'annual' } | null>(null);
  const [isProcessingReturn, setIsProcessingReturn] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');

  // Handle Paystack return on page load
  useEffect(() => {
    const handlePaystackReturn = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const payment = urlParams.get('payment');
      const reference = urlParams.get('reference');

      console.log('SubscriptionManagement: Paystack return detected', { 
        payment, 
        reference,
        fullUrl: window.location.href 
      });

      if (payment === 'failed') {
        toast({
          title: 'Payment Failed',
          description: 'Your payment could not be processed',
          variant: 'destructive',
        });
        window.history.replaceState({}, '', '/subscription-management');
        return;
      }

      if (payment === 'success' && reference) {
        setIsProcessingReturn(true);
        toast({
          title: 'Payment Successful!',
          description: 'Your subscription has been activated successfully',
        });
        
        window.history.replaceState({}, '', '/subscription-management');
        setTimeout(() => navigate('/supplier-dashboard'), 2000);
        setIsProcessingReturn(false);
      }
    };

    handlePaystackReturn();
  }, [navigate, toast]);

  // Get user email on component mount
  useEffect(() => {
    const getUserEmail = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user.email) {
        setUserEmail(session.user.email);
      }
    };
    getUserEmail();
  }, []);

  const handleSelectPlan = async (planId: string, billingCycle: 'monthly' | 'annual') => {
    // Fetch plan details
    const { data: plan } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();
    
    if (plan) {
      setSelectedPlan({ 
        planId, 
        planName: plan.name,
        amount: billingCycle === 'monthly' ? plan.price_monthly : plan.price_annual,
        billingCycle 
      });
    }
  };

  const handlePaymentSuccess = () => {
    toast({
      title: "Subscription Activated",
      description: "Your subscription has been successfully activated!",
    });
    setSelectedPlan(null);
    navigate('/supplier-dashboard');
  };

  const handlePaymentError = () => {
    toast({
      title: "Payment Failed",
      description: "Failed to process payment. Please try again.",
      variant: "destructive",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/supplier-dashboard')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {isProcessingReturn ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">Processing your subscription...</p>
            <p className="text-sm text-muted-foreground">Please wait while we activate your subscription</p>
          </div>
        ) : (
          <Tabs defaultValue="plans" className="w-full">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="plans">Available Plans</TabsTrigger>
              <TabsTrigger value="current">Current Subscription</TabsTrigger>
            </TabsList>
            <TabsContent value="plans" className="mt-6">
              <SubscriptionPlans onSelectPlan={handleSelectPlan} />
            </TabsContent>
            <TabsContent value="current" className="mt-6">
              <SubscriptionStatus />
            </TabsContent>
          </Tabs>
        )}

        <Dialog open={!!selectedPlan} onOpenChange={() => setSelectedPlan(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Complete Your Subscription</DialogTitle>
            </DialogHeader>
            {selectedPlan && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  You're subscribing to the {selectedPlan.billingCycle} plan.
                </p>

                {enabledProviders.length === 0 ? (
                  <div className="text-center py-6">
                    <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-sm text-muted-foreground mb-4">
                      No payment methods configured. Please add a payment method first.
                    </p>
                    <Button variant="outline" onClick={() => navigate('/payment-methods')}>
                      Manage Payment Methods
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {enabledProviders.includes('paystack') && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">Paystack</h4>
                          {defaultProvider === 'paystack' && (
                            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">Default</span>
                          )}
                        </div>
                        <PaystackButton
                          email={userEmail}
                          amount={selectedPlan.amount}
                          planId={selectedPlan.planId}
                          planName={selectedPlan.planName}
                          billingCycle={selectedPlan.billingCycle}
                          paymentType="subscription"
                          onSuccess={handlePaymentSuccess}
                          onError={handlePaymentError}
                        />
                      </div>
                    )}

                    {enabledProviders.length > 1 && enabledProviders.includes('paystack') && (
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-2 text-muted-foreground">Or</span>
                        </div>
                      </div>
                    )}

                    {enabledProviders.includes('peach') && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">Peach Payments</h4>
                          {defaultProvider === 'peach' && (
                            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">Default</span>
                          )}
                        </div>
                        <PeachPaymentButton
                          email={userEmail}
                          amount={selectedPlan.amount}
                          planId={selectedPlan.planId}
                          planName={selectedPlan.planName}
                          billingCycle={selectedPlan.billingCycle}
                          paymentType="subscription"
                          onSuccess={handlePaymentSuccess}
                          onError={handlePaymentError}
                        />
                      </div>
                    )}

                    {(enabledProviders.includes('paystack') || enabledProviders.includes('peach')) && 
                     enabledProviders.includes('paypal') && (
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-2 text-muted-foreground">Or</span>
                        </div>
                      </div>
                    )}

                    {enabledProviders.includes('paypal') && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">PayPal</h4>
                          {defaultProvider === 'paypal' && (
                            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">Default</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">PayPal integration coming soon</p>
                      </div>
                    )}

                    <div className="pt-4 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate('/payment-methods')}
                        className="w-full"
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        Manage Payment Methods
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
};

export default SubscriptionManagement;
