import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { 
  MapPin, Star, Phone, Mail, Globe, Building2, Clock, DollarSign, 
  Award, ArrowLeft, MessageSquare, Facebook, Instagram, Linkedin, 
  Twitter, BadgeCheck, Image as ImageIcon, Calendar, Crown
} from 'lucide-react';
import { FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import SupplierMapLazy from '@/components/SupplierMapLazy';
import BookingRequestForm from '@/components/BookingRequestForm';
import SendMessageDialog from '@/components/SendMessageDialog';
import ServiceProviderReviews from '@/components/ServiceProviderReviews';
import ServiceProviderReviewDetailDialog from '@/components/ServiceProviderReviewDetailDialog';

interface ProviderDetail {
  id: string;
  company_name: string;
  company_type: string;
  company_description: string | null;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number | null;
  service_categories: string[] | null;
  service_areas: string[] | null;
  overall_rating: number | null;
  total_jobs: number | null;
  response_time_hours: number | null;
  company_phone: string | null;
  company_email: string | null;
  website_url: string | null;
  contact_person_name: string | null;
  contact_person_title: string | null;
  accepted_payment_methods: string[] | null;
  hourly_rate: number | null;
  minimum_service_fee: number | null;
  certifications: string[] | null;
  established_year: number | null;
  number_of_employees: number | null;
  annual_turnover_range: string | null;
  is_premium: boolean | null;
  is_verified: boolean | null;
  profile_images: string[];
  operating_hours: any;
  availability_calendar: any;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  twitter_url: string | null;
  linkedin_url: string | null;
  profile_views: number | null;
  profile_clicks: number | null;
  quote_requests: number | null;
}

const ProviderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    const fetchProvider = async () => {
      try {
        const { data, error } = await supabase
          .from('service_provider_profiles')
          .select('*')
          .eq('id', id)
          .eq('verification_status', 'approved')
          .maybeSingle();

        if (error) throw error;
        
        if (data) {
          const providerData = {
            ...data,
            profile_images: Array.isArray(data.profile_images) ? data.profile_images : []
          } as ProviderDetail;
          setProvider(providerData);

          // Track view
          await supabase
            .from('service_provider_profiles')
            .update({ profile_views: (data.profile_views || 0) + 1 })
            .eq('id', id);
        }
      } catch (error: any) {
        toast({
          title: "Error loading provider",
          description: error.message,
          variant: "destructive",
        });
        navigate('/providers');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchProvider();
    }
  }, [id, navigate, toast]);

  const handleContactClick = () => {
    if (provider?.id) {
      supabase
        .from('service_provider_profiles')
        .update({ profile_clicks: (provider.profile_clicks || 0) + 1 })
        .eq('id', provider.id)
        .then();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Loading provider details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <p className="text-center text-muted-foreground">Provider not found</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate('/providers')} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Services
        </Button>

        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-foreground">{provider.company_name}</h1>
                {provider.is_verified && (
                  <Badge variant="default" className="flex items-center gap-1">
                    <BadgeCheck className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
                {provider.is_premium && (
                  <Badge variant="secondary">Premium</Badge>
                )}
              </div>
              
              <div className="flex items-center gap-4 text-muted-foreground mb-2">
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{provider.city}, {provider.state_province}</span>
                </div>
                {provider.overall_rating !== null && (
                  <button
                    onClick={() => setReviewDetailOpen(true)}
                    className="flex items-center gap-1 hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <Star className="h-4 w-4 fill-primary text-primary" />
                    <span className="font-medium">{provider.overall_rating.toFixed(1)}</span>
                    {provider.total_jobs && <span className="text-sm">({provider.total_jobs} reviews)</span>}
                  </button>
                )}
              </div>

              <p className="text-muted-foreground">{provider.company_type}</p>
            </div>

            <div className="flex gap-2">
              {provider.is_premium ? (
                <Button size="lg" onClick={() => setBookingDialogOpen(true)}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Service
                </Button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button size="lg" variant="outline" disabled className="opacity-75">
                    <Crown className="h-4 w-4 mr-2" />
                    Booking (Premium Only)
                  </Button>
                  <div className="flex gap-2">
                    {provider.company_phone && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={`tel:${provider.company_phone}`}>
                          <Phone className="h-4 w-4 mr-1" />
                          Call
                        </a>
                      </Button>
                    )}
                    {provider.whatsapp_number && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={`https://wa.me/${provider.whatsapp_number.replace(/\D/g, '')}`} target="_blank">
                          <FaWhatsapp className="h-4 w-4 mr-1" />
                          WhatsApp
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gallery */}
            {provider.profile_images && provider.profile_images.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5" />
                    Gallery
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {provider.profile_images.map((image, index) => (
                      <div 
                        key={index}
                        className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setSelectedImage(image)}
                      >
                        <img 
                          src={image} 
                          alt={`${provider.company_name} - Image ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* About */}
            <Card>
              <CardHeader>
                <CardTitle>About {provider.company_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  {provider.company_description || 'Professional service provider dedicated to quality and customer satisfaction.'}
                </p>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {provider.established_year && (
                    <div>
                      <p className="text-muted-foreground">Established</p>
                      <p className="font-medium">{provider.established_year}</p>
                    </div>
                  )}
                  {provider.number_of_employees && (
                    <div>
                      <p className="text-muted-foreground">Employees</p>
                      <p className="font-medium">{provider.number_of_employees}</p>
                    </div>
                  )}
                  {provider.response_time_hours && (
                    <div>
                      <p className="text-muted-foreground">Response Time</p>
                      <p className="font-medium">{provider.response_time_hours} hours</p>
                    </div>
                  )}
                  {provider.service_radius_km && (
                    <div>
                      <p className="text-muted-foreground">Service Radius</p>
                      <p className="font-medium">{provider.service_radius_km} km</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Services Offered */}
            {provider.service_categories && provider.service_categories.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Services Offered
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {provider.service_categories.map((category, index) => (
                      <Badge key={index} variant="secondary">
                        {category}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Pricing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {provider.hourly_rate && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Hourly Rate</span>
                    <span className="font-medium">R{provider.hourly_rate}/hour</span>
                  </div>
                )}
                {provider.minimum_service_fee && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Minimum Service Fee</span>
                    <span className="font-medium">R{provider.minimum_service_fee}</span>
                  </div>
                )}
                {provider.accepted_payment_methods && provider.accepted_payment_methods.length > 0 && (
                  <div>
                    <p className="text-muted-foreground mb-2">Accepted Payment Methods</p>
                    <div className="flex flex-wrap gap-2">
                      {provider.accepted_payment_methods.map((method, index) => (
                        <Badge key={index} variant="outline">
                          {method}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Certifications */}
            {provider.certifications && provider.certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Certifications & Accreditations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {provider.certifications.map((cert, index) => (
                      <Badge key={index} variant="secondary" className="flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        {cert}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Location Map */}
            {provider.latitude && provider.longitude && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Location
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SupplierMapLazy 
                    latitude={provider.latitude} 
                    longitude={provider.longitude}
                    companyName={provider.company_name}
                    address={`${provider.street_address}, ${provider.city}, ${provider.state_province} ${provider.postal_code}`}
                  />
                  <p className="text-sm text-muted-foreground mt-4">
                    {provider.street_address}, {provider.city}, {provider.state_province} {provider.postal_code}
                  </p>
                  {provider.service_areas && provider.service_areas.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium mb-2">Service Areas:</p>
                      <div className="flex flex-wrap gap-2">
                        {provider.service_areas.map((area, index) => (
                          <Badge key={index} variant="outline">{area}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Reviews Section */}
            <ServiceProviderReviews
              providerId={provider.id}
              providerName={provider.company_name}
              averageRating={provider.overall_rating || 0}
              totalReviews={provider.total_jobs || 0}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {provider.contact_person_name && (
                  <div>
                    <p className="text-sm text-muted-foreground">Contact Person</p>
                    <p className="font-medium">{provider.contact_person_name}</p>
                    {provider.contact_person_title && (
                      <p className="text-sm text-muted-foreground">{provider.contact_person_title}</p>
                    )}
                  </div>
                )}
                
                <Separator />
                
                {provider.company_phone && (
                  <Button variant="outline" className="w-full justify-start" asChild onClick={handleContactClick}>
                    <a href={`tel:${provider.company_phone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      {provider.company_phone}
                    </a>
                  </Button>
                )}
                
                {provider.company_email && (
                  <Button variant="outline" className="w-full justify-start" asChild onClick={handleContactClick}>
                    <a href={`mailto:${provider.company_email}`}>
                      <Mail className="h-4 w-4 mr-2" />
                      {provider.company_email}
                    </a>
                  </Button>
                )}
                
                {provider.website_url && (
                  <Button variant="outline" className="w-full justify-start" asChild onClick={handleContactClick}>
                    <a href={provider.website_url} target="_blank" rel="noopener noreferrer">
                      <Globe className="h-4 w-4 mr-2" />
                      Visit Website
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Operating Hours */}
            {provider.operating_hours && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Operating Hours
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {Object.entries(provider.operating_hours).map(([day, hours]) => (
                      <div key={day} className="flex justify-between">
                        <span className="capitalize">{day}</span>
                        <span className="text-muted-foreground">{hours as string}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Social Media */}
            <Card>
              <CardHeader>
                <CardTitle>Connect With Us</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {provider.whatsapp_number && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={`https://wa.me/${provider.whatsapp_number.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                      <FaWhatsapp className="h-4 w-4 mr-2" />
                      WhatsApp
                    </a>
                  </Button>
                )}
                <Button variant="outline" className="w-full justify-start" onClick={() => setMessageDialogOpen(true)}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Send Message
                </Button>
                {provider.facebook_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={provider.facebook_url} target="_blank" rel="noopener noreferrer">
                      <Facebook className="h-4 w-4 mr-2" />
                      Facebook
                    </a>
                  </Button>
                )}
                {provider.instagram_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={provider.instagram_url} target="_blank" rel="noopener noreferrer">
                      <Instagram className="h-4 w-4 mr-2" />
                      Instagram
                    </a>
                  </Button>
                )}
                {provider.linkedin_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={provider.linkedin_url} target="_blank" rel="noopener noreferrer">
                      <Linkedin className="h-4 w-4 mr-2" />
                      LinkedIn
                    </a>
                  </Button>
                )}
                {provider.twitter_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={provider.twitter_url} target="_blank" rel="noopener noreferrer">
                      <Twitter className="h-4 w-4 mr-2" />
                      Twitter
                    </a>
                  </Button>
                )}
                {provider.tiktok_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={provider.tiktok_url} target="_blank" rel="noopener noreferrer">
                      <FaTiktok className="h-4 w-4 mr-2" />
                      TikTok
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Provider Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Profile Views</span>
                  <span className="font-medium">{provider.profile_views || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Profile Clicks</span>
                  <span className="font-medium">{provider.profile_clicks || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Service Requests</span>
                  <span className="font-medium">{provider.quote_requests || 0}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Image Modal */}
      {selectedImage && (
        <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
          <DialogContent className="max-w-4xl">
            <img 
              src={selectedImage} 
              alt={provider.company_name}
              className="w-full h-auto rounded-lg"
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Booking Request Form */}
      <BookingRequestForm
        providerId={provider.id}
        providerName={provider.company_name}
        providerType="service_provider"
        isPremium={provider.is_premium || false}
        serviceCategories={provider.service_categories || []}
        open={bookingDialogOpen}
        onOpenChange={setBookingDialogOpen}
      />

      {/* Send Message Dialog */}
      <SendMessageDialog
        providerId={provider.id}
        providerName={provider.company_name}
        providerType="service_provider"
        open={messageDialogOpen}
        onOpenChange={setMessageDialogOpen}
      />

      {/* Review Detail Dialog */}
      <ServiceProviderReviewDetailDialog
        providerId={provider.id}
        providerName={provider.company_name}
        averageRating={provider.overall_rating || 0}
        open={reviewDetailOpen}
        onOpenChange={setReviewDetailOpen}
      />

      <Footer />
    </div>
  );
};

export default ProviderDetail;
