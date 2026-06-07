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
  Crown, Briefcase, Mail, ArrowLeft, Image as ImageIcon, Calendar, Clock 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import ProfileGalleryUpload from '@/components/ProfileGalleryUpload';
import BookingManagement from '@/components/BookingManagement';
import CalendarManagement from '@/components/CalendarManagement';
import BusinessHoursManagement from '@/components/BusinessHoursManagement';
import VerificationDocumentsUpload from '@/components/VerificationDocumentsUpload';

interface ProviderProfile {
  id: string;
  user_id: string;
  company_name: string;
  is_premium: boolean | null;
  is_verified: boolean | null;
  verification_status: string;
  verification_documents: any;
  rejection_reason: string | null;
  profile_views: number | null;
  profile_clicks: number | null;
  quote_requests: number | null;
  overall_rating: number | null;
  total_jobs: number | null;
  profile_images: string[];
}

interface QuoteRequest {
  id: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string | null;
  company_name: string | null;
  message: string;
  status: string | null;
  created_at: string | null;
}

const ProviderDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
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

      // Fetch service provider profile
      const { data: providerData, error } = await supabase
        .from('service_provider_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!providerData) {
        // No provider profile - check if they have a supplier profile instead
        const { data: supplierData } = await supabase
          .from('supplier_profiles')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (supplierData) {
          // Redirect to supplier dashboard
          navigate('/supplier-dashboard', { replace: true });
          return;
        }

        // No profile at all - redirect to register
        navigate('/register', { replace: true });
        return;
      }

      setProfile({
        ...providerData,
        profile_images: Array.isArray(providerData.profile_images) 
          ? (providerData.profile_images as string[]) 
          : []
      });

      setQuoteRequests([]);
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
      value: (profile.overall_rating ?? 0).toFixed(1),
      icon: Star,
      description: `${profile.total_jobs || 0} jobs`,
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
                Service Provider Dashboard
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
            <TabsTrigger value="overview">
              <Briefcase className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="gallery">
              <ImageIcon className="h-4 w-4 mr-2" />
              Gallery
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
            <TabsTrigger value="inquiries">
              <Mail className="h-4 w-4 mr-2" />
              Inquiries
            </TabsTrigger>
            <TabsTrigger value="verification">
              Verification
            </TabsTrigger>
          </TabsList>

          <TabsContent value="verification">
            <VerificationDocumentsUpload
              kind="service_provider"
              profileId={profile.id}
              userId={profile.user_id}
              verificationStatus={profile.verification_status}
              initialDocs={profile.verification_documents}
              rejectionReason={profile.rejection_reason}
            />
          </TabsContent>

          <TabsContent value="gallery">
            <ProfileGalleryUpload
              profileId={profile.id}
              profileType="provider"
              currentImages={profile.profile_images || []}
              isPremium={profile.is_premium || false}
              onImagesUpdate={(images) => setProfile(prev => prev ? { ...prev, profile_images: images } : null)}
            />
          </TabsContent>

          {profile.is_premium && (
            <TabsContent value="bookings">
              <BookingManagement
                providerId={profile.id}
                providerType="service_provider"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          {profile.is_premium && (
            <TabsContent value="calendar">
              <CalendarManagement
                providerId={profile.id}
                providerType="service_provider"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          {profile.is_premium && (
            <TabsContent value="hours">
              <BusinessHoursManagement
                providerId={profile.id}
                providerType="service_provider"
                isPremium={profile.is_premium}
              />
            </TabsContent>
          )}

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Service Provider Overview</CardTitle>
                <CardDescription>
                  Manage your service provider profile and track performance
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Button 
                    variant="outline" 
                    onClick={() => navigate('/profile-management')}
                    className="justify-start"
                  >
                    Edit Profile & Services
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => navigate(`/provider/${profile.id}`)}
                    className="justify-start"
                  >
                    View Public Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="inquiries" className="space-y-4">
            <Card>
              <CardContent className="text-center py-8">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">No inquiries yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  When customers contact you, their inquiries will appear here
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default ProviderDashboard;
