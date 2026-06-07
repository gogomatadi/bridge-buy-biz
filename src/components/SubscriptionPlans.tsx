import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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
    discount?: string;
  };
  is_active: boolean;
}

interface SubscriptionPlansProps {
  supplierId?: string;
  onSelectPlan?: (planId: string, billingCycle: 'monthly' | 'annual') => void;
}

const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({ supplierId, onSelectPlan }) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBilling, setSelectedBilling] = useState<'monthly' | 'annual'>('monthly');
  const { toast } = useToast();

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

  const getPrice = (plan: SubscriptionPlan) => {
    if (plan.price_monthly === 0 && plan.price_annual === 0) return 'Free';
    if (selectedBilling === 'annual') {
      return `R${plan.price_annual}/year`;
    }
    return `R${plan.price_monthly}/month`;
  };

  const featuresList = (features: SubscriptionPlan['features']) => [
    `${features.max_categories === 999 ? 'Unlimited' : features.max_categories} product ${features.max_categories === 1 ? 'category' : 'categories'}`,
    `${features.max_images} profile ${features.max_images === 1 ? 'image' : 'images'}`,
    `${features.description_length} character description`,
    ...(features.verified_badge ? ['Verified badge'] : []),
    ...(features.can_add_promotions ? ['Sponsored ads capability'] : []),
    ...(features.can_respond_to_reviews ? ['Respond to reviews'] : []),
    ...(features.analytics_access ? ['Analytics dashboard'] : []),
    ...(features.priority_support ? ['Priority support'] : []),
    ...(features.featured_placement ? ['Featured placement'] : []),
  ];

  if (isLoading) {
    return <div className="text-center py-8">Loading plans...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold">Choose Your Plan</h2>
        <p className="text-muted-foreground">
          Start free, upgrade when you're ready to grow
        </p>
        
        <div className="flex items-center justify-center gap-4">
          <Button
            variant={selectedBilling === 'monthly' ? 'default' : 'outline'}
            onClick={() => setSelectedBilling('monthly')}
          >
            Monthly
          </Button>
          <Button
            variant={selectedBilling === 'annual' ? 'default' : 'outline'}
            onClick={() => setSelectedBilling('annual')}
          >
            Annual
            <Badge variant="secondary" className="ml-2">Save R188</Badge>
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isFree = plan.price_monthly === 0 && plan.price_annual === 0;
          const isPremium = !isFree;

          return (
            <Card 
              key={plan.id} 
              className={isPremium ? 'border-2 border-primary relative' : ''}
            >
              {isPremium && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-gradient-to-r from-primary to-accent">
                    <Crown className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold text-foreground">
                    {getPrice(plan)}
                  </span>
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {featuresList(plan.features).map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                {onSelectPlan && (
                  <Button
                    className="w-full"
                    variant={isPremium ? 'default' : 'outline'}
                    onClick={() => onSelectPlan(plan.id, selectedBilling)}
                  >
                    {isFree ? 'Current Plan' : 'Upgrade Now'}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default SubscriptionPlans;
