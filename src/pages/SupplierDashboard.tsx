import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Eye, MousePointer, MessageSquare, Star, TrendingUp, 
  Crown, Mail, ArrowLeft, Image as ImageIcon, Calendar, Clock 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import PremiumAnalytics from '@/components/PremiumAnalytics';
import VerificationDocumentsUpload from '@/components/VerificationDocumentsUpload';
import GalleryProductsManager from '@/components/GalleryProductsManager';
import BookingManagement from '@/components/BookingManagement';
import CalendarManagement from '@/components/CalendarManagement';
import BusinessHoursManagement from '@/components/BusinessHoursManagement';

interface SupplierProfile {
  id: string;
  user_id: string;
  company_name: string;
  is_premium: boolean;
  is_verified: boolean;
  verification_status: string;
  verification_documents: any;
  rejection_reason: string | null;
  profile_views: number;
  profile_clicks: number;
  quote_requests: number;
  overall_rating: number;
  total_orders: number;
  profile_images: string[];
  product_categories: string[];
}

interface QuoteRequest {
  id: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string;
  company_name: string;
  message: string;
  status: string;
  created_at: string;
}

const SupplierDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate('/auth', { replace: true });
        return;
      }

      // Fetch supplier profile
      const { data: supplierData } = await supabase
        .from('supplier_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!supplierData) {
        // No supplier profile - check if they have a provider profile instead
        const { data: providerData } = await supabase
          .from('service_provider_profiles')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (providerData) {
          // Redirect to provider dashboard
          navigate('/provider-dashboard', { replace: true });
          return;
        }

        // No profile at all - redirect to register
        navigate('/register', { replace: true });
        return;
      }

      setProfile({
        ...supplierData,
        profile_images: Array.isArray(supplierData.profile_images) 
          ? (supplierData.profile_images as string[]) 
          : [],
        product_categories: Array.isArray(supplierData.product_categories) 
          ? (supplierData.product_categories as string[]) 
          : []
      });

      // Fetch quote requests
      const { data: quotes } = await supabase
        .from('quote_requests')
        .select('*')
        .eq('supplier_id', supplierData.id)
        .order('created_at', { ascending: false });

      setQuoteRequests(quotes || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuoteStatus = async (quoteId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('quote_requests')
        .update({ status })
        .eq('id', quoteId);

      if (error) throw error;

      setQuoteRequests(prev => 
        prev.map(q => q.id === quoteId ? { ...q, status } : q)
      );

      toast({
        title: "Status updated",
        description: "Quote request status has been updated.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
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

  if (!profile) {
    return null;
  }

  const analyticsCards = [
    {
      title: 'Profile Views',
      value: profile.profile_views || 0,
      icon: Eye,
      description: 'Total profile visits',
      color: 'text-blue-500',
    },
    {
      title: 'Profile Clicks',
      value: profile.profile_clicks || 0,
      icon: MousePointer,
      description: 'Contact button clicks',
      color: 'text-green-500',
    },
    {
      title: 'Quote Requests',
      value: profile.quote_requests || 0,
      icon: MessageSquare,
      description: 'Total inquiries',
      color: 'text-purple-500',
    },
    {
      title: 'Average Rating',
      value: profile.overall_rating?.toFixed(1) || '0.0',
      icon: Star,
      description: `${profile.total_orders || 0} reviews`,
      color: 'text-yellow-500',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                {profile.company_name}
                {profile.is_verified && (
                  <Badge variant="outline" className="text-xs">Verified</Badge>
                )}
              </h1>
              <p className="text-muted-foreground mt-1">
                Supplier Dashboard
              </p>
            </div>
          {!profile.is_premium && (
              <Button onClick={() => navigate('/subscription')}>
                <Crown className="h-4 w-4 mr-2" />
                Upgrade to Premium
              </Button>
            )}
            {profile.is_premium && (
              <Button onClick={() => navigate('/promotions')} variant="outline">
                <TrendingUp className="h-4 w-4 mr-2" />
                Manage Promotions
              </Button>
            )}
          </div>

          {profile.is_premium && (
            <Badge className="bg-gradient-to-r from-primary to-accent">
              <Crown className="h-3 w-3 mr-1" />
              Premium Member
            </Badge>
          )}
        </div>

        {/* Analytics Cards */}
        {profile.is_premium ? (
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            {analyticsCards.map((card) => (
              <Card key={card.title}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center justify-between">
                    {card.title}
                    <card.icon className={`h-4 w-4 ${card.color}`} />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{card.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {card.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="mb-8 border-2 border-primary/20">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <TrendingUp className="h-12 w-12 mx-auto text-primary opacity-50" />
                <div>
                  <h3 className="text-lg font-semibold mb-2">
                    Unlock Analytics with Premium
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Upgrade to premium to track profile views, clicks, and quote requests
                  </p>
                  <Button onClick={() => navigate('/subscription')}>
                    <Crown className="h-4 w-4 mr-2" />
                    Upgrade Now - R99/month
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="gallery" className="space-y-4">
          <TabsList>
            {profile.is_premium && (
              <TabsTrigger value="analytics">
                <TrendingUp className="h-4 w-4 mr-2" />
                Analytics
              </TabsTrigger>
            )}
            <TabsTrigger value="gallery">
              <ImageIcon className="h-4 w-4 mr-2" />
              Gallery & Products
            </TabsTrigger>
            {profile.is_premium && (
              <TabsTrigger value="bookings">
                <Calendar className="h-4 w-4 mr-2" />
                Bookings
              </TabsTrigger>
            )}
            {profile.is_premium && (
              <TabsTrigger value="calendar">
                <Calendar className="h-4 w-4 mr-2" />
                Calendar
              </TabsTrigger>
            )}
            {profile.is_premium && (
              <TabsTrigger value="hours">
                <Clock className="h-4 w-4 mr-2" />
                Operating Hours
              </TabsTrigger>
            )}
            <TabsTrigger value="quotes">
              <Mail className="h-4 w-4 mr-2" />
              Quote Requests
            </TabsTrigger>
            <TabsTrigger value="verification">
              <ImageIcon className="h-4 w-4 mr-2" />
              Verification
            </TabsTrigger>
          </TabsList>

          <TabsContent value="verification">
            <VerificationDocumentsUpload
              kind="supplier"
              profileId={profile.id}
              userId={profile.user_id}
              verificationStatus={profile.verification_status}
              initialDocs={profile.verification_documents}
              rejectionReason={profile.rejection_reason}
            />
          </TabsContent>

          <TabsContent value="gallery">
            <GalleryProductsManager
              profileId={profile.id}
              profileType="supplier"
              currentImages={profile.profile_images || []}
              isPremium={profile.is_premium || false}
              supplierCategory={profile.product_categories?.[0]}
              onImagesUpdate={(images) => setProfile(prev => prev ? { ...prev, profile_images: images } : null)}
            />
          </TabsContent>

          {profile.is_premium && (
            <TabsContent value="bookings">
              <BookingManagement
                providerId={profile.id}
                providerType="supplier"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          {profile.is_premium && (
            <TabsContent value="calendar">
              <CalendarManagement
                providerId={profile.id}
                providerType="supplier"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          {profile.is_premium && (
            <TabsContent value="hours">
              <BusinessHoursManagement
                providerId={profile.id}
                providerType="supplier"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          {profile.is_premium && (
            <TabsContent value="analytics">
              <PremiumAnalytics
                supplierId={profile.id}
                profileViews={profile.profile_views || 0}
                profileClicks={profile.profile_clicks || 0}
                quoteRequests={profile.quote_requests || 0}
                averageRating={profile.overall_rating || 0}
              />
            </TabsContent>
          )}

          <TabsContent value="quotes" className="space-y-4">
            {quoteRequests.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No quote requests yet</p>
                </CardContent>
              </Card>
            ) : (
              quoteRequests.map((quote) => (
                <Card key={quote.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{quote.requester_name}</CardTitle>
                        {quote.company_name && (
                          <CardDescription>{quote.company_name}</CardDescription>
                        )}
                      </div>
                      <Badge
                        variant={
                          quote.status === 'pending' ? 'default' :
                          quote.status === 'responded' ? 'secondary' :
                          'outline'
                        }
                      >
                        {quote.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <p><strong>Email:</strong> {quote.requester_email}</p>
                      {quote.requester_phone && (
                        <p><strong>Phone:</strong> {quote.requester_phone}</p>
                      )}
                      <p><strong>Message:</strong></p>
                      <p className="text-muted-foreground">{quote.message}</p>
                      <p className="text-xs text-muted-foreground">
                        Received: {new Date(quote.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.location.href = `mailto:${quote.requester_email}`}
                      >
                        Reply via Email
                      </Button>
                      {quote.status === 'pending' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      updateQuoteStatus(quote.id, 'responded');
                    }}
                  >
                    Mark as Responded
                  </Button>
                )}
                      {quote.status === 'responded' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateQuoteStatus(quote.id, 'closed')}
                        >
                          Close Request
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default SupplierDashboard;
