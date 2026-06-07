import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, CreditCard, FileText, Settings, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface Subscription {
  id: string;
  plan_id: string;
  billing_cycle: string;
  status: string;
  start_date: string;
  end_date: string;
  auto_renew: boolean;
  subscription_plans: {
    name: string;
    price_monthly: number;
    price_annual: number;
  };
}

interface PaymentMethod {
  id: string;
  provider: string;
  type: string;
  is_default: boolean;
  card_last4?: string;
  card_brand?: string;
  card_exp_month?: number;
  card_exp_year?: number;
}

const BillingPortal = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBillingData();
  }, []);

  const loadBillingData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate('/auth');
        return;
      }

      // Load subscription
      const { data: subData, error: subError } = await supabase
        .from('user_subscriptions')
        .select('*, subscription_plans(*)')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();

      if (!subError && subData) {
        setSubscription(subData as any);
      }

      // Load payment methods
      const { data: pmData, error: pmError } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });

      if (!pmError && pmData) {
        setPaymentMethods(pmData);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription) return;

    const confirmCancel = window.confirm(
      'Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.'
    );

    if (!confirmCancel) return;

    try {
      const { error } = await supabase
        .from('user_subscriptions')
        .update({ 
          status: 'cancelled',
          auto_renew: false,
        })
        .eq('id', subscription.id);

      if (error) throw error;

      toast({
        title: 'Subscription Cancelled',
        description: 'Your subscription has been cancelled. You will have access until the end of your billing period.',
      });

      loadBillingData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleAutoRenew = async () => {
    if (!subscription) return;

    try {
      const { error } = await supabase
        .from('user_subscriptions')
        .update({ auto_renew: !subscription.auto_renew })
        .eq('id', subscription.id);

      if (error) throw error;

      toast({
        title: 'Auto-Renew Updated',
        description: `Auto-renew has been ${!subscription.auto_renew ? 'enabled' : 'disabled'}.`,
      });

      loadBillingData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">Loading billing information...</div>
        </main>
        <Footer />
      </div>
    );
  }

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

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
            <Settings className="h-8 w-8" />
            Billing Portal
          </h1>
          <p className="text-muted-foreground">
            Manage your subscription, payment methods, and billing history
          </p>
        </div>

        <Tabs defaultValue="subscription" className="space-y-6">
          <TabsList>
            <TabsTrigger value="subscription">Subscription</TabsTrigger>
            <TabsTrigger value="payment-methods">Payment Methods</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
          </TabsList>

          <TabsContent value="subscription">
            {subscription ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>Current Plan</CardTitle>
                        <CardDescription>
                          {subscription.subscription_plans.name} Plan
                        </CardDescription>
                      </div>
                      <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
                        {subscription.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium">Billing Cycle</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {subscription.billing_cycle}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Amount</p>
                        <p className="text-sm text-muted-foreground">
                          ${subscription.billing_cycle === 'monthly'
                            ? subscription.subscription_plans.price_monthly
                            : subscription.subscription_plans.price_annual}
                          /{subscription.billing_cycle === 'monthly' ? 'mo' : 'yr'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Start Date</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(subscription.start_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Next Billing Date</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(subscription.end_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t">
                      <div>
                        <p className="text-sm font-medium">Auto-Renew</p>
                        <p className="text-sm text-muted-foreground">
                          {subscription.auto_renew ? 'Enabled' : 'Disabled'}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        onClick={handleToggleAutoRenew}
                      >
                        {subscription.auto_renew ? 'Disable' : 'Enable'} Auto-Renew
                      </Button>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => navigate('/subscription')}
                        className="flex-1"
                      >
                        Upgrade Plan
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleCancelSubscription}
                        className="flex-1"
                      >
                        Cancel Subscription
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {!subscription.auto_renew && subscription.status === 'active' && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Auto-Renew Disabled</AlertTitle>
                    <AlertDescription>
                      Your subscription will expire on {new Date(subscription.end_date).toLocaleDateString()}.
                      Enable auto-renew to continue enjoying premium features.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-4">No active subscription</p>
                  <Button onClick={() => navigate('/subscription')}>
                    View Plans
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="payment-methods">
            <Card>
              <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
                <CardDescription>
                  Manage your saved payment methods
                </CardDescription>
              </CardHeader>
              <CardContent>
                {paymentMethods.length === 0 ? (
                  <div className="text-center py-8">
                    <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground mb-4">No payment methods saved</p>
                    <p className="text-sm text-muted-foreground">
                      Payment methods will be saved when you make your first purchase
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paymentMethods.map((method) => (
                      <div
                        key={method.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <CreditCard className="h-8 w-8" />
                          <div>
                            <p className="font-medium">
                              {method.card_brand} •••• {method.card_last4}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Expires {method.card_exp_month}/{method.card_exp_year}
                            </p>
                          </div>
                        </div>
                        {method.is_default && (
                          <Badge variant="secondary">Default</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>Billing History</CardTitle>
                    <CardDescription>
                      View all your invoices and receipts
                    </CardDescription>
                  </div>
                  <Button onClick={() => navigate('/invoices')}>
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-4">
                    Click "View All" to see your complete billing history
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default BillingPortal;
