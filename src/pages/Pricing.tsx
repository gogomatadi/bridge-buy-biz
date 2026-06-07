import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Check, X, Crown, Shield, TrendingUp, MessageSquare, 
  Star, Award, BarChart3, HeadphonesIcon, ArrowLeft 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { PaystackButton } from '@/components/PaystackButton';
import PayPalButton from '@/components/PayPalButton';
import { useDefaultPaymentMethod } from '@/hooks/useDefaultPaymentMethod';

interface SubscriptionPlan {
  id: string;
  name: string;
  price_monthly: number;
  price_annual: number;
  features: {
    max_categories: number;
    verified_badge: boolean;
    max_images: number;
    description_length: number;
    can_add_promotions: boolean;
    can_respond_to_reviews: boolean;
    analytics_access: boolean;
    priority_support: boolean;
    featured_placement?: boolean;
  };
}

const Pricing = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { enabledProviders } = useDefaultPaymentMethod();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<{ 
    planId: string; 
    planName: string;
    amount: number;
    billingCycle: 'monthly' | 'annual';
    supplierId: string;
  } | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true });

      if (error) throw error;
      setPlans((data || []) as unknown as SubscriptionPlan[]);
    } catch (error: any) {
      toast({
        title: "Error loading plans",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPlan = async (planId: string) => {
    const plan = plans.find(p => p.id === planId);
    if (plan && (plan.price_monthly > 0 || plan.price_annual > 0)) {
      // Check if user is logged in
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Login Required",
          description: "Please log in to subscribe to a premium plan",
          variant: "destructive",
        });
        navigate('/auth');
        return;
      }
      
      // Get or create supplier profile
      const { data: supplierProfile } = await supabase
        .from('supplier_profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .single();

      if (!supplierProfile) {
        toast({
          title: "Supplier Profile Required",
          description: "Please complete your supplier registration first",
          variant: "destructive",
        });
        navigate('/register');
        return;
      }
      
      setUserEmail(session.user.email || '');
      setSelectedPlan({ 
        planId, 
        planName: plan.name,
        amount: billingCycle === 'monthly' ? plan.price_monthly : plan.price_annual,
        billingCycle,
        supplierId: supplierProfile.id
      });
    } else {
      toast({
        title: "Free Plan",
        description: "You're already on the free plan. Register as a supplier to get started!",
      });
      navigate('/register');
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

  const handlePaymentError = (error: Error) => {
    toast({
      title: "Payment Failed",
      description: error.message,
      variant: "destructive",
    });
  };

  const freePlan = plans.find(p => p.price_monthly === 0 && p.price_annual === 0);
  const premiumMonthly = plans.find(p => p.name.includes('Monthly') && p.price_monthly > 0);
  const premiumAnnual = plans.find(p => p.name.includes('Annual') && p.price_annual > 0);

  const getDisplayedPremium = () => {
    return billingCycle === 'monthly' ? premiumMonthly : premiumAnnual;
  };

  const comparisonFeatures = [
    {
      category: 'Profile & Visibility',
      features: [
        { name: 'Product Categories', free: '1 category', premium: 'Unlimited categories' },
        { name: 'Profile Images', free: '3 images', premium: '10 images' },
        { name: 'Description Length', free: '200 characters', premium: '1000 characters' },
        { name: 'Verified Badge', free: false, premium: true },
        { name: 'Featured Placement', free: false, premium: true },
      ]
    },
    {
      category: 'Marketing & Promotion',
      features: [
        { name: 'Sponsored Ads', free: false, premium: true },
        { name: 'Priority in Search Results', free: false, premium: true },
        { name: 'Homepage Banner Ads', free: false, premium: true },
      ]
    },
    {
      category: 'Customer Engagement',
      features: [
        { name: 'Receive Quote Requests', free: true, premium: true },
        { name: 'Respond to Reviews', free: false, premium: true },
        { name: 'Direct Messaging', free: true, premium: true },
      ]
    },
    {
      category: 'Analytics & Insights',
      features: [
        { name: 'Profile Views Tracking', free: false, premium: true },
        { name: 'Click-Through Rate', free: false, premium: true },
        { name: 'Quote Conversion Analytics', free: false, premium: true },
        { name: 'Performance Dashboard', free: false, premium: true },
      ]
    },
    {
      category: 'Support',
      features: [
        { name: 'Email Support', free: true, premium: true },
        { name: 'Priority Support', free: false, premium: true },
        { name: 'Dedicated Account Manager', free: false, premium: true },
      ]
    }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">Loading plans...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {/* Hero Section */}
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-4xl md:text-5xl font-bold">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Start for free, upgrade to premium when you're ready to grow your business
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <Button
            variant={billingCycle === 'monthly' ? 'default' : 'outline'}
            onClick={() => setBillingCycle('monthly')}
            size="lg"
          >
            Monthly
          </Button>
          <Button
            variant={billingCycle === 'annual' ? 'default' : 'outline'}
            onClick={() => setBillingCycle('annual')}
            size="lg"
          >
            Annual
            <Badge variant="secondary" className="ml-2">Save 17%</Badge>
          </Button>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto mb-16">
          {/* Free Plan */}
          {freePlan && (
            <Card className="relative">
              <CardHeader>
                <CardTitle className="text-2xl">Free</CardTitle>
                <CardDescription>
                  <span className="text-4xl font-bold text-foreground">R0</span>
                  <span className="text-muted-foreground">/forever</span>
                </CardDescription>
                <p className="text-sm text-muted-foreground mt-2">
                  Perfect for getting started
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-sm">1 product category</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-sm">3 profile images</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Basic profile listing</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Receive quote requests</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <X className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-muted-foreground">No verified badge</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <X className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-muted-foreground">No analytics</span>
                  </li>
                </ul>
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => navigate('/register')}
                >
                  Get Started Free
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Premium Plan */}
          {getDisplayedPremium() && (
            <Card className="relative border-2 border-primary shadow-lg">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <Badge className="bg-gradient-to-r from-primary to-accent px-4 py-1">
                  <Crown className="h-4 w-4 mr-1" />
                  Most Popular
                </Badge>
              </div>
              <CardHeader className="pt-8">
                <CardTitle className="text-2xl">Premium</CardTitle>
                <CardDescription>
                  <span className="text-4xl font-bold text-foreground">
                    R{billingCycle === 'monthly' ? getDisplayedPremium()!.price_monthly : getDisplayedPremium()!.price_annual}
                  </span>
                  <span className="text-muted-foreground">
                    /{billingCycle === 'monthly' ? 'month' : 'year'}
                  </span>
                   {billingCycle === 'annual' && (
                    <div className="mt-2">
                      <Badge variant="secondary">Save R100 per year</Badge>
                    </div>
                  )}
                </CardDescription>
                <p className="text-sm text-muted-foreground mt-2">
                  Everything you need to grow
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Shield className="h-4 w-4 text-primary" />
                    <span>Verified Badge</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span>Analytics</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <span>Featured Ads</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <HeadphonesIcon className="h-4 w-4 text-primary" />
                    <span>Priority Support</span>
                  </div>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm font-medium">Everything in Free, plus:</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Unlimited product categories</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Up to 10 profile images</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Verified badge & featured placement</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Sponsored ads capability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Respond to customer reviews</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">Full analytics dashboard</span>
                  </li>
                </ul>
                <Button 
                  className="w-full" 
                  onClick={() => handleSelectPlan(getDisplayedPremium()!.id)}
                >
                  <Crown className="h-4 w-4 mr-2" />
                  Upgrade to Premium
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Detailed Feature Comparison */}
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-8">
            Detailed Feature Comparison
          </h2>
          
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-4 font-semibold">Features</th>
                      <th className="text-center p-4 font-semibold w-32">Free</th>
                      <th className="text-center p-4 font-semibold w-32 bg-primary/5">
                        <div className="flex items-center justify-center gap-2">
                          <Crown className="h-4 w-4 text-primary" />
                          Premium
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonFeatures.map((category, categoryIndex) => (
                      <>
                        <tr key={`category-${categoryIndex}`} className="border-t-2">
                          <td colSpan={3} className="p-4 font-semibold bg-muted/50">
                            {category.category}
                          </td>
                        </tr>
                        {category.features.map((feature, featureIndex) => (
                          <tr 
                            key={`feature-${categoryIndex}-${featureIndex}`}
                            className="border-t hover:bg-muted/30"
                          >
                            <td className="p-4">{feature.name}</td>
                            <td className="p-4 text-center">
                              {typeof feature.free === 'boolean' ? (
                                feature.free ? (
                                  <Check className="h-5 w-5 text-success mx-auto" />
                                ) : (
                                  <X className="h-5 w-5 text-muted-foreground mx-auto" />
                                )
                              ) : (
                                <span className="text-sm">{feature.free}</span>
                              )}
                            </td>
                            <td className="p-4 text-center bg-primary/5">
                              {typeof feature.premium === 'boolean' ? (
                                feature.premium ? (
                                  <Check className="h-5 w-5 text-primary mx-auto" />
                                ) : (
                                  <X className="h-5 w-5 text-muted-foreground mx-auto" />
                                )
                              ) : (
                                <span className="text-sm font-medium">{feature.premium}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mt-16">
          <h2 className="text-3xl font-bold text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Can I switch plans at any time?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Yes! You can upgrade from Free to Premium at any time. Premium subscriptions can be cancelled before renewal.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What payment methods do you accept?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  We accept PayPal for secure and convenient payments. More payment options coming soon.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Is there a contract or commitment?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  No contracts required. Both monthly and annual plans can be cancelled at any time. Annual plans offer better value with 17% savings.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Payment Dialog */}
        <Dialog open={!!selectedPlan} onOpenChange={() => setSelectedPlan(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Complete Your Subscription</DialogTitle>
            </DialogHeader>
            {selectedPlan && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium">Plan: {selectedPlan.planName}</p>
                  <p className="text-sm font-medium">
                    Amount: R{selectedPlan.amount} ({selectedPlan.billingCycle})
                  </p>
                </div>
                
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Choose your preferred payment method:
                  </p>

                  {enabledProviders.includes('paypal') && (
                    <PayPalButton
                      type="subscription"
                      subscriptionData={{
                        planId: selectedPlan.planId,
                        billingCycle: selectedPlan.billingCycle,
                      }}
                      onSuccess={handlePaymentSuccess}
                      onError={handlePaymentError}
                    />
                  )}

                  {enabledProviders.includes('paystack') && (
                    <PaystackButton
                      email={userEmail}
                      amount={selectedPlan.amount}
                      planId={selectedPlan.planId}
                      planName={selectedPlan.planName}
                      billingCycle={selectedPlan.billingCycle}
                      paymentType="subscription"
                      onSuccess={handlePaymentSuccess}
                      onError={() => handlePaymentError(new Error('Payment failed'))}
                    />
                  )}

                  {enabledProviders.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No payment providers are currently enabled. Please contact support.
                    </p>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
