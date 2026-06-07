import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, TrendingUp, Eye, MousePointer, Calendar, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import PayPalButton from '@/components/PayPalButton';

const promotionSchema = z.object({
  promotion_type: z.enum(['featured', 'banner', 'sponsored']),
  duration_days: z.number().min(7).max(90),
  banner_link_url: z.string().url().optional().or(z.literal('')),
});

type PromotionFormData = z.infer<typeof promotionSchema>;

interface Promotion {
  id: string;
  promotion_type: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  impressions: number;
  clicks: number;
  price_paid: number;
}

const PromotionManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [supplierProfile, setSupplierProfile] = useState<any>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPromotion, setSelectedPromotion] = useState<PromotionFormData | null>(null);

  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm<PromotionFormData>({
    resolver: zodResolver(promotionSchema),
    defaultValues: {
      promotion_type: 'featured',
      duration_days: 7,
    }
  });

  const watchedValues = watch();

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      navigate('/auth');
      return;
    }

    await loadSupplierProfile(user.id);
  };

  const loadSupplierProfile = async (userId: string) => {
    try {
      const { data: profile, error } = await supabase
        .from('supplier_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      setSupplierProfile(profile);
      await loadPromotions(profile.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      navigate('/supplier-dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPromotions = async (supplierId: string) => {
    const { data, error } = await supabase
      .from('promotions')
      .select('*')
      .eq('supplier_id', supplierId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPromotions(data);
    }
  };

  const calculatePrice = (type: string, days: number): number => {
    const rates: Record<string, number> = {
      featured: 99.99, // Base price for 30 days
      banner: 199.99,
      sponsored: 149.99,
    };
    return ((rates[type] || 99.99) * days) / 30;
  };

  const onSubmit = async (data: PromotionFormData) => {
    // Store the form data and trigger PayPal payment
    setSelectedPromotion(data);
  };

  const handlePaymentSuccess = async () => {
    if (!selectedPromotion) return;

    toast({
      title: "Payment Successful",
      description: `Your promotion has been activated for ${selectedPromotion.duration_days} days`,
    });

    setSelectedPromotion(null);
    reset();
    
    if (supplierProfile) {
      await loadPromotions(supplierProfile.id);
    }
  };

  const handlePaymentError = (error: Error) => {
    toast({
      title: "Payment Failed",
      description: error.message,
      variant: "destructive",
    });
  };

  const togglePromotion = async (promotionId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('promotions')
      .update({ is_active: !isActive })
      .eq('id', promotionId);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: `Promotion ${!isActive ? 'activated' : 'deactivated'}`,
      });
      await loadPromotions(supplierProfile.id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">Loading...</div>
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
          Back to Dashboard
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
            <Sparkles className="h-8 w-8" />
            Promotion Management
          </h1>
          <p className="text-muted-foreground">
            Boost your visibility and reach more customers with sponsored promotions
          </p>
        </div>

        <Tabs defaultValue="create" className="space-y-6">
          <TabsList>
            <TabsTrigger value="create">Create Promotion</TabsTrigger>
            <TabsTrigger value="active">Active Promotions</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="create">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Promotion</CardTitle>
                  <CardDescription>
                    Choose a promotion type and duration to increase your visibility
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="promotion_type">Promotion Type</Label>
                      <Select 
                        {...register('promotion_type')}
                        onValueChange={(value) => reset({ promotion_type: value as any })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="featured">Featured Listing - $99.99/month</SelectItem>
                          <SelectItem value="banner">Sponsored Banner - $199.99/month</SelectItem>
                          <SelectItem value="sponsored">Sponsored Placement - $149.99/month</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.promotion_type && (
                        <p className="text-sm text-destructive">{errors.promotion_type.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="duration_days">Duration (days)</Label>
                      <Input
                        id="duration_days"
                        type="number"
                        min="7"
                        max="90"
                        {...register('duration_days', { valueAsNumber: true })}
                      />
                      {errors.duration_days && (
                        <p className="text-sm text-destructive">{errors.duration_days.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="banner_link_url">Link URL (Optional)</Label>
                      <Input
                        id="banner_link_url"
                        type="url"
                        placeholder="https://example.com"
                        {...register('banner_link_url')}
                      />
                      {errors.banner_link_url && (
                        <p className="text-sm text-destructive">{errors.banner_link_url.message}</p>
                      )}
                    </div>

                    <div className="p-4 bg-muted rounded-lg mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Total Price:</span>
                        <span className="text-2xl font-bold">
                          ${calculatePrice(watchedValues.promotion_type, watchedValues.duration_days).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        For {watchedValues.duration_days} days of promotion
                      </p>
                    </div>

                    {selectedPromotion ? (
                      <PayPalButton
                        type="promotion"
                        promotionData={{
                          promotionType: selectedPromotion.promotion_type,
                          duration: selectedPromotion.duration_days,
                        }}
                        onSuccess={handlePaymentSuccess}
                        onError={handlePaymentError}
                      />
                    ) : (
                      <Button type="submit" className="w-full">
                        <Sparkles className="h-4 w-4 mr-2" />
                        Continue to Payment
                      </Button>
                    )}
                  </form>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Featured Listing</CardTitle>
                    <CardDescription>$99.99 per month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Appear at the top of search results</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Featured badge on your profile</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Increased visibility to potential customers</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Sponsored Banner</CardTitle>
                    <CardDescription>$199.99 per month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Banner display on search pages</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Maximum visibility and impressions</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Custom link to your promotions</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Sponsored Placement</CardTitle>
                    <CardDescription>$149.99 per month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Highlighted in specific categories</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Targeted exposure to relevant customers</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-primary mt-0.5" />
                        <span>Better conversion rates</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="active">
            <div className="space-y-4">
              {promotions.filter(p => p.is_active && new Date(p.end_date) > new Date()).length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <Sparkles className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">No active promotions</p>
                  </CardContent>
                </Card>
              ) : (
                promotions
                  .filter(p => p.is_active && new Date(p.end_date) > new Date())
                  .map((promotion) => (
                    <Card key={promotion.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg capitalize">
                              {promotion.promotion_type.replace('_', ' ')}
                            </CardTitle>
                            <CardDescription>
                              <div className="flex items-center gap-2 mt-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(promotion.start_date).toLocaleDateString()} - {new Date(promotion.end_date).toLocaleDateString()}
                              </div>
                            </CardDescription>
                          </div>
                          <Badge variant="default">Active</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div className="flex items-center gap-2">
                            <Eye className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div className="text-2xl font-bold">{promotion.impressions}</div>
                              <div className="text-xs text-muted-foreground">Impressions</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <MousePointer className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div className="text-2xl font-bold">{promotion.clicks}</div>
                              <div className="text-xs text-muted-foreground">Clicks</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div className="text-2xl font-bold">
                                {promotion.impressions > 0 
                                  ? ((promotion.clicks / promotion.impressions) * 100).toFixed(1)
                                  : '0'}%
                              </div>
                              <div className="text-xs text-muted-foreground">CTR</div>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => togglePromotion(promotion.id, promotion.is_active)}
                        >
                          Deactivate Promotion
                        </Button>
                      </CardContent>
                    </Card>
                  ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history">
            <div className="space-y-4">
              {promotions.filter(p => !p.is_active || new Date(p.end_date) <= new Date()).length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">No promotion history</p>
                  </CardContent>
                </Card>
              ) : (
                promotions
                  .filter(p => !p.is_active || new Date(p.end_date) <= new Date())
                  .map((promotion) => (
                    <Card key={promotion.id} className="opacity-75">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg capitalize">
                              {promotion.promotion_type.replace('_', ' ')}
                            </CardTitle>
                            <CardDescription>
                              <div className="flex items-center gap-2 mt-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(promotion.start_date).toLocaleDateString()} - {new Date(promotion.end_date).toLocaleDateString()}
                              </div>
                            </CardDescription>
                          </div>
                          <Badge variant="secondary">Ended</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="font-bold">{promotion.impressions}</div>
                            <div className="text-muted-foreground">Impressions</div>
                          </div>
                          <div>
                            <div className="font-bold">{promotion.clicks}</div>
                            <div className="text-muted-foreground">Clicks</div>
                          </div>
                          <div>
                            <div className="font-bold">
                              {promotion.impressions > 0 
                                ? ((promotion.clicks / promotion.impressions) * 100).toFixed(1)
                                : '0'}%
                            </div>
                            <div className="text-muted-foreground">CTR</div>
                          </div>
                          <div>
                            <div className="font-bold">R{promotion.price_paid}</div>
                            <div className="text-muted-foreground">Total Spent</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default PromotionManagement;
