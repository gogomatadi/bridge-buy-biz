import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  MapPin, Star, Phone, Mail, Globe, Building2, Package, 
  Clock, Truck, CreditCard, Award, ArrowLeft, MessageSquare, 
  Facebook, Instagram, Linkedin, Twitter, BadgeCheck, Image as ImageIcon, Calendar
} from 'lucide-react';
import { FaTiktok, FaWhatsapp } from 'react-icons/fa';
import QuoteRequestForm from '@/components/QuoteRequestForm';
import SaveSupplierButton from '@/components/SaveSupplierButton';
import BookingRequestForm from '@/components/BookingRequestForm';
import SendMessageDialog from '@/components/SendMessageDialog';
import ReviewDetailDialog from '@/components/ReviewDetailDialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import SupplierProducts from '@/components/SupplierProducts';
import SupplierReviews from '@/components/SupplierReviews';
import SupplierMap from '@/components/SupplierMapLazy';

interface SupplierDetail {
  id: string;
  company_name: string;
  company_type: string;
  company_description: string;
  street_address: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number;
  product_categories: string[];
  overall_rating: number;
  total_orders: number;
  response_time_hours: number;
  lead_time_days: number;
  company_phone: string;
  company_email: string;
  website_url: string;
  contact_person_name: string;
  contact_person_title: string;
  delivery_options: string[];
  accepted_payment_methods: string[];
  minimum_order_value: number;
  certifications: string[];
  established_year: number;
  number_of_employees: number;
  annual_turnover_range: string;
  service_areas: string[];
  is_premium: boolean;
  is_verified: boolean;
  profile_images: string[];
  operating_hours: any;
  whatsapp_number: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  twitter_url: string;
  linkedin_url: string;
  profile_views: number;
  profile_clicks: number;
  quote_requests: number;
}

const SupplierDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    const fetchSupplier = async () => {
      try {
        const { data, error } = await supabase
          .from('supplier_profiles')
          .select('*')
          .eq('id', id)
          .eq('verification_status', 'approved')
          .maybeSingle();

        if (error) throw error;
        
        // Cast profile_images from Json to string[]
        if (data) {
          const supplierData = {
            ...data,
            profile_images: Array.isArray(data.profile_images) ? data.profile_images : []
          } as SupplierDetail;
          setSupplier(supplierData);

          // Track view
          await supabase
            .from('supplier_profiles')
            .update({ profile_views: (data.profile_views || 0) + 1 })
            .eq('id', id);
        }
      } catch (error: any) {
        toast({
          title: "Error loading supplier",
          description: error.message,
          variant: "destructive",
        });
        navigate('/suppliers');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchSupplier();
    }
  }, [id, navigate, toast]);

  const handleWhatsAppClick = () => {
    if (!supplier?.whatsapp_number) return;
    const message = encodeURIComponent(`Hi ${supplier.company_name}, I'd like to enquire about your products/services.`);
    window.open(`https://wa.me/${supplier.whatsapp_number.replace(/[^0-9]/g, '')}?text=${message}`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">Loading supplier details...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!supplier) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/suppliers')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Suppliers
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Company Overview */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-3xl">{supplier.company_name}</CardTitle>
                      {supplier.is_verified && (
                        <BadgeCheck className="h-8 w-8 text-primary" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">{supplier.company_type}</Badge>
                      {supplier.is_premium && (
                        <Badge className="bg-gradient-to-r from-primary to-accent">
                          Premium Supplier
                        </Badge>
                      )}
                      <Badge variant="outline">
                        <Award className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() => setReviewDetailOpen(true)}
                      className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <Star className="h-6 w-6 text-yellow-500 fill-current" />
                      <span className="text-2xl font-bold">{supplier.overall_rating.toFixed(1)}</span>
                    </button>
                    <SaveSupplierButton supplierId={supplier.id} />
                  </div>
                </div>
                <CardDescription className="text-base mt-4">
                  {supplier.company_description}
                </CardDescription>
              </CardHeader>

              {/* Image Gallery */}
              {supplier.profile_images && supplier.profile_images.length > 0 && (
                <CardContent>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <ImageIcon className="h-4 w-4" />
                      Gallery
                    </h4>
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                      {supplier.profile_images.map((image, index) => (
                        <div
                          key={index}
                          className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setSelectedImage(image)}
                        >
                          <img
                            src={image}
                            alt={`${supplier.company_name} ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Product Categories */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Product Categories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {supplier.product_categories.map((category) => (
                    <Badge key={category} variant="outline" className="text-sm">
                      {category}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Service Details */}
            <Card>
              <CardHeader>
                <CardTitle>Service Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      Lead Time
                    </div>
                    <p className="font-medium">{supplier.lead_time_days} days</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MessageSquare className="h-4 w-4" />
                      Response Time
                    </div>
                    <p className="font-medium">{supplier.response_time_hours} hours</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Package className="h-4 w-4" />
                      Total Orders
                    </div>
                    <p className="font-medium">{supplier.total_orders}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      Service Radius
                    </div>
                    <p className="font-medium">{supplier.service_radius_km} km</p>
                  </div>
                </div>

                {supplier.minimum_order_value && (
                  <>
                    <Separator />
                    <div className="space-y-1">
                      <div className="text-sm text-muted-foreground">Minimum Order Value</div>
                      <p className="text-xl font-bold text-primary">R{supplier.minimum_order_value.toFixed(2)}</p>
                    </div>
                  </>
                )}

                {supplier.delivery_options && supplier.delivery_options.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Truck className="h-4 w-4" />
                        Delivery Options
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {supplier.delivery_options.map((option) => (
                          <Badge key={option} variant="secondary">
                            {option}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {supplier.accepted_payment_methods && supplier.accepted_payment_methods.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <CreditCard className="h-4 w-4" />
                        Accepted Payment Methods
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {supplier.accepted_payment_methods.map((method) => (
                          <Badge key={method} variant="secondary">
                            {method}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Company Information */}
            {(supplier.certifications?.length > 0 || supplier.established_year || supplier.number_of_employees) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Company Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {supplier.established_year && (
                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Established</div>
                        <p className="font-medium">{supplier.established_year}</p>
                      </div>
                    )}
                    {supplier.number_of_employees && (
                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Employees</div>
                        <p className="font-medium">{supplier.number_of_employees}</p>
                      </div>
                    )}
                    {supplier.annual_turnover_range && (
                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Annual Turnover</div>
                        <p className="font-medium">{supplier.annual_turnover_range}</p>
                      </div>
                    )}
                  </div>

                  {supplier.certifications && supplier.certifications.length > 0 && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Award className="h-4 w-4" />
                          Certifications
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {supplier.certifications.map((cert) => (
                            <Badge key={cert} variant="outline">
                              {cert}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Products/Services Catalog */}
            <SupplierProducts 
              supplierId={supplier.id}
              onRequestQuote={() => setQuoteDialogOpen(true)}
            />

            {/* Reviews Section */}
            <SupplierReviews
              supplierId={supplier.id}
              supplierName={supplier.company_name}
              averageRating={supplier.overall_rating}
              totalReviews={supplier.total_orders}
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {supplier.contact_person_name && (
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">Contact Person</div>
                    <p className="font-medium">{supplier.contact_person_name}</p>
                    {supplier.contact_person_title && (
                      <p className="text-sm text-muted-foreground">{supplier.contact_person_title}</p>
                    )}
                  </div>
                )}

                <Separator />

                <div className="space-y-3">
                  {supplier.company_phone && (
                    <a 
                      href={`tel:${supplier.company_phone}`}
                      className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
                    >
                      <Phone className="h-4 w-4" />
                      {supplier.company_phone}
                    </a>
                  )}
                  {supplier.company_email && (
                    <a 
                      href={`mailto:${supplier.company_email}`}
                      className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
                    >
                      <Mail className="h-4 w-4" />
                      {supplier.company_email}
                    </a>
                  )}
                  {supplier.website_url && (
                    <a 
                      href={supplier.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
                    >
                      <Globe className="h-4 w-4" />
                      Visit Website
                    </a>
                  )}
                  {supplier.whatsapp_number && (
                    <a 
                      href={`https://wa.me/${supplier.whatsapp_number.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
                    >
                      <FaWhatsapp className="h-4 w-4" />
                      WhatsApp: {supplier.whatsapp_number}
                    </a>
                  )}
                </div>

                <Separator />

                {/* Social Media Links */}
                {(supplier.facebook_url || supplier.instagram_url || supplier.twitter_url || supplier.linkedin_url || supplier.tiktok_url) && (
                  <>
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Follow Us</div>
                      <div className="flex gap-2">
                        {supplier.facebook_url && (
                          <a href={supplier.facebook_url} target="_blank" rel="noopener noreferrer">
                            <Button size="icon" variant="outline">
                              <Facebook className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                        {supplier.instagram_url && (
                          <a href={supplier.instagram_url} target="_blank" rel="noopener noreferrer">
                            <Button size="icon" variant="outline">
                              <Instagram className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                        {supplier.twitter_url && (
                          <a href={supplier.twitter_url} target="_blank" rel="noopener noreferrer">
                            <Button size="icon" variant="outline">
                              <Twitter className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                        {supplier.linkedin_url && (
                          <a href={supplier.linkedin_url} target="_blank" rel="noopener noreferrer">
                            <Button size="icon" variant="outline">
                              <Linkedin className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                        {supplier.tiktok_url && (
                          <a href={supplier.tiktok_url} target="_blank" rel="noopener noreferrer">
                            <Button size="icon" variant="outline">
                              <FaTiktok className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </div>
                    <Separator />
                  </>
                )}

                <div className="space-y-2">
                  {supplier.is_premium && (
                    <Button className="w-full" onClick={() => setBookingDialogOpen(true)}>
                      <Calendar className="h-4 w-4 mr-2" />
                      Book Appointment
                    </Button>
                  )}
                  <Button className="w-full" variant={supplier.is_premium ? "outline" : "default"} onClick={() => setQuoteDialogOpen(true)}>
                    <Mail className="h-4 w-4 mr-2" />
                    Request Quote
                  </Button>
                  {supplier.whatsapp_number && (
                    <Button 
                      variant="outline" 
                      className="w-full bg-green-50 hover:bg-green-100 text-green-600 hover:text-green-700 border-green-200"
                      onClick={() => {
                        handleWhatsAppClick();
                        // Track click
                        supabase
                          .from('supplier_profiles')
                          .update({ profile_clicks: (supplier.profile_clicks || 0) + 1 })
                          .eq('id', supplier.id);
                      }}
                    >
                      <FaWhatsapp className="h-4 w-4 mr-2" />
                      Chat on WhatsApp
                    </Button>
                  )}
                  <Button variant="outline" className="w-full" onClick={() => setMessageDialogOpen(true)}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Location */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">
                  {supplier.street_address}<br />
                  {supplier.city}, {supplier.state_province}<br />
                  {supplier.postal_code}<br />
                  {supplier.country}
                </p>

                {/* Map */}
                {supplier.latitude && supplier.longitude && (
                  <React.Suspense fallback={<div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground">Loading map...</div>}>
                    <SupplierMap
                      latitude={supplier.latitude}
                      longitude={supplier.longitude}
                      companyName={supplier.company_name}
                      address={`${supplier.street_address}, ${supplier.city}`}
                    />
                  </React.Suspense>
                )}

                {supplier.service_areas && supplier.service_areas.length > 0 && (
                  <>
                    <Separator className="my-3" />
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Service Areas</div>
                      <div className="flex flex-wrap gap-1">
                        {supplier.service_areas.map((area) => (
                          <Badge key={area} variant="outline" className="text-xs">
                            {area}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Image Modal */}
        {selectedImage && (
          <div 
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setSelectedImage(null)}
          >
            <img
              src={selectedImage}
              alt="Full size"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        )}

        {/* Quote Request Dialog */}
        <QuoteRequestForm
          supplierId={supplier.id}
          supplierName={supplier.company_name}
          open={quoteDialogOpen}
          onOpenChange={setQuoteDialogOpen}
        />

        {/* Booking Request Dialog */}
        <BookingRequestForm
          providerId={supplier.id}
          providerName={supplier.company_name}
          providerType="supplier"
          isPremium={supplier.is_premium}
          serviceCategories={supplier.product_categories}
          open={bookingDialogOpen}
          onOpenChange={setBookingDialogOpen}
        />

        {/* Send Message Dialog */}
        <SendMessageDialog
          providerId={supplier.id}
          providerName={supplier.company_name}
          providerType="supplier"
          open={messageDialogOpen}
          onOpenChange={setMessageDialogOpen}
        />

        {/* Review Detail Dialog */}
        <ReviewDetailDialog
          supplierId={supplier.id}
          supplierName={supplier.company_name}
          averageRating={supplier.overall_rating}
          open={reviewDetailOpen}
          onOpenChange={setReviewDetailOpen}
        />
      </main>
      <Footer />
    </div>
  );
};

export default SupplierDetail;
