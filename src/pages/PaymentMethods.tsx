import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CreditCard, Check, ArrowLeft, Plus } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';

interface PaymentMethod {
  id: string;
  provider: 'paystack' | 'peach' | 'paypal';
  is_default: boolean;
  is_enabled: boolean;
  created_at: string;
}

const PAYMENT_PROVIDERS = [
  {
    id: 'paystack',
    name: 'Paystack',
    description: 'Card payments and mobile money',
    icon: '💳',
    color: 'bg-blue-100 dark:bg-blue-950',
  },
  {
    id: 'peach',
    name: 'Peach Payments',
    description: 'Secure card processing',
    icon: '🍑',
    color: 'bg-orange-100 dark:bg-orange-950',
  },
  {
    id: 'paypal',
    name: 'PayPal',
    description: 'PayPal balance and cards',
    icon: '💰',
    color: 'bg-indigo-100 dark:bg-indigo-950',
  },
];

const PaymentMethods = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate('/auth');
        return;
      }

      await fetchPaymentMethods();
    } catch (error: any) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load payment methods',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentMethods = async () => {
    const { data, error } = await supabase
      .from('user_payment_preferences')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching payment methods:', error);
      return;
    }

    setPaymentMethods((data || []) as PaymentMethod[]);
  };

  const addPaymentMethod = async (provider: string) => {
    setUpdating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      // Check if this is the first payment method
      const isFirst = paymentMethods.length === 0;

      const { error } = await supabase
        .from('user_payment_preferences')
        .insert({
          user_id: user.id,
          provider: provider,
          is_default: isFirst, // Set as default if it's the first one
          is_enabled: true,
        });

      if (error) {
        if (error.code === '23505') {
          throw new Error('This payment method is already added');
        }
        throw error;
      }

      toast({
        title: 'Success',
        description: `${PAYMENT_PROVIDERS.find(p => p.id === provider)?.name} has been added`,
      });

      setDialogOpen(false);
      setSelectedProvider(null);
      await fetchPaymentMethods();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUpdating(false);
    }
  };

  const setDefaultPaymentMethod = async (methodId: string, provider: string) => {
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('user_payment_preferences')
        .update({ is_default: true })
        .eq('id', methodId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `${PAYMENT_PROVIDERS.find(p => p.id === provider)?.name} set as default`,
      });

      await fetchPaymentMethods();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUpdating(false);
    }
  };

  const togglePaymentMethod = async (methodId: string, currentStatus: boolean) => {
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('user_payment_preferences')
        .update({ is_enabled: !currentStatus })
        .eq('id', methodId);

      if (error) throw error;

      await fetchPaymentMethods();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUpdating(false);
    }
  };

  const removePaymentMethod = async (methodId: string, provider: string) => {
    if (!confirm('Are you sure you want to remove this payment method?')) {
      return;
    }

    setUpdating(true);
    try {
      const { error } = await supabase
        .from('user_payment_preferences')
        .delete()
        .eq('id', methodId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `${PAYMENT_PROVIDERS.find(p => p.id === provider)?.name} has been removed`,
      });

      await fetchPaymentMethods();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUpdating(false);
    }
  };

  const getProviderInfo = (provider: string) => {
    return PAYMENT_PROVIDERS.find(p => p.id === provider);
  };

  const availableProviders = PAYMENT_PROVIDERS.filter(
    provider => !paymentMethods.find(m => m.provider === provider.id)
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 mt-20">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/supplier-dashboard')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">Payment Methods</h1>
              <p className="text-muted-foreground">Manage your preferred payment providers</p>
            </div>
            
            {availableProviders.length > 0 && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Payment Method
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Payment Method</DialogTitle>
                    <DialogDescription>
                      Choose a payment provider to add to your account
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3">
                    {availableProviders.map(provider => (
                      <Card
                        key={provider.id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          selectedProvider === provider.id ? 'ring-2 ring-primary' : ''
                        }`}
                        onClick={() => setSelectedProvider(provider.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-lg ${provider.color}`}>
                              <span className="text-2xl">{provider.icon}</span>
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold">{provider.name}</h3>
                              <p className="text-sm text-muted-foreground">{provider.description}</p>
                            </div>
                            {selectedProvider === provider.id && (
                              <Check className="h-5 w-5 text-primary" />
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button
                    onClick={() => selectedProvider && addPaymentMethod(selectedProvider)}
                    disabled={!selectedProvider || updating}
                    className="w-full"
                  >
                    {updating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      'Add Selected Method'
                    )}
                  </Button>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {paymentMethods.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No payment methods yet</h3>
                <p className="text-muted-foreground text-center mb-6">
                  Add your preferred payment providers to streamline your checkout experience
                </p>
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Payment Method
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {paymentMethods.map(method => {
                const providerInfo = getProviderInfo(method.provider);
                if (!providerInfo) return null;

                return (
                  <Card key={method.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-lg ${providerInfo.color}`}>
                            <span className="text-2xl">{providerInfo.icon}</span>
                          </div>
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              {providerInfo.name}
                              {method.is_default && (
                                <Badge variant="default">Default</Badge>
                              )}
                              {!method.is_enabled && (
                                <Badge variant="secondary">Disabled</Badge>
                              )}
                            </CardTitle>
                            <CardDescription>{providerInfo.description}</CardDescription>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={method.is_enabled}
                              onCheckedChange={() => togglePaymentMethod(method.id, method.is_enabled)}
                              disabled={updating}
                            />
                            <Label>Enabled</Label>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {!method.is_default && method.is_enabled && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDefaultPaymentMethod(method.id, method.provider)}
                              disabled={updating}
                            >
                              Set as Default
                            </Button>
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removePaymentMethod(method.id, method.provider)}
                            disabled={updating || method.is_default}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                      {method.is_default && (
                        <p className="text-xs text-muted-foreground mt-4">
                          This is your default payment method. Remove "Default" status before deleting.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>About Payment Methods</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>• Your default payment method will be used for all transactions unless you choose otherwise</p>
              <p>• You can enable or disable payment methods without removing them</p>
              <p>• Disabled payment methods won't appear during checkout</p>
              <p>• You need at least one enabled payment method to make purchases</p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentMethods;