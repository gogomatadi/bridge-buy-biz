import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Calendar, CreditCard, AlertCircle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

interface Subscription {
  id: string;
  plan_id: string;
  billing_cycle: string;
  status: string;
  start_date: string;
  end_date: string;
  next_payment_date: string | null;
  auto_renew: boolean;
  paystack_subscription_code: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  subscription_plans: {
    name: string;
    price_monthly: number;
    price_annual: number;
  };
}

export const SubscriptionStatus = () => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchSubscription();
  }, []);

  const fetchSubscription = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_subscriptions')
        .select(`
          *,
          subscription_plans (
            name,
            price_monthly,
            price_annual
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setSubscription(data);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManageSubscription = async (action: 'cancel' | 'enable') => {
    if (!subscription) return;

    setActionLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-paystack-subscription', {
        body: {
          subscriptionCode: subscription.paystack_subscription_code,
          action,
        },
      });

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || 'Failed to manage subscription');
      }

      toast({
        title: action === 'cancel' ? 'Subscription Cancelled' : 'Subscription Reactivated',
        description: data.message,
      });

      // Refresh subscription data
      await fetchSubscription();
    } catch (error) {
      console.error('Subscription management error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to manage subscription',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Active Subscription</CardTitle>
          <CardDescription>
            You don't have an active subscription. Subscribe to a plan to access premium features.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const statusColors = {
    active: 'bg-green-500',
    cancelled: 'bg-red-500',
    expired: 'bg-gray-500',
  };

  const price = subscription.billing_cycle === 'monthly' 
    ? subscription.subscription_plans.price_monthly 
    : subscription.subscription_plans.price_annual;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              {subscription.subscription_plans.name} Plan
              <Badge className={statusColors[subscription.status as keyof typeof statusColors]}>
                {subscription.status}
              </Badge>
            </CardTitle>
            <CardDescription>
              {subscription.billing_cycle} billing
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">R{price}</div>
            <div className="text-sm text-muted-foreground">
              per {subscription.billing_cycle === 'annual' ? 'year' : 'month'}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Start Date</p>
              <p className="text-sm text-muted-foreground">
                {format(new Date(subscription.start_date), 'MMM dd, yyyy')}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">
                {subscription.status === 'active' ? 'Renewal Date' : 'End Date'}
              </p>
              <p className="text-sm text-muted-foreground">
                {format(new Date(subscription.end_date), 'MMM dd, yyyy')}
              </p>
            </div>
          </div>

          {subscription.next_payment_date && subscription.status === 'active' && (
            <div className="flex items-start gap-3">
              <CreditCard className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium">Next Payment</p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(subscription.next_payment_date), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            {subscription.auto_renew ? (
              <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-medium">Auto-Renewal</p>
              <p className="text-sm text-muted-foreground">
                {subscription.auto_renew ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>
        </div>

        {subscription.cancelled_at && (
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-orange-900">Subscription Cancelled</p>
                <p className="text-sm text-orange-700">
                  Cancelled on {format(new Date(subscription.cancelled_at), 'MMM dd, yyyy')}
                </p>
                {subscription.cancellation_reason && (
                  <p className="text-sm text-orange-600 mt-1">
                    Reason: {subscription.cancellation_reason}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-4">
          {subscription.status === 'active' ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={actionLoading}>
                  {actionLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Cancel Subscription'
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel Subscription</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
                  <AlertDialogAction onClick={() => handleManageSubscription('cancel')}>
                    Yes, Cancel
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : subscription.status === 'cancelled' && (
            <Button onClick={() => handleManageSubscription('enable')} disabled={actionLoading}>
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Reactivate Subscription'
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
