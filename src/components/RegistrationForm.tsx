import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { X, MapPin, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import BusinessHoursInput, { BusinessHours, defaultBusinessHours } from '@/components/BusinessHoursInput';

const businessRegistrationSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  phone: z.string().optional(),
  businessName: z.string().min(2, 'Business name is required'),
  businessType: z.string().min(1, 'Please select a business type'),
  businessRegistrationNumber: z.string().optional(),
  taxNumber: z.string().optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  businessDescription: z.string().optional(),
  numberOfEmployees: z.string().optional(),
  annualRevenueRange: z.string().optional(),
  streetAddress: z.string().min(5, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  stateProvince: z.string().min(2, 'State/Province is required'),
  postalCode: z.string().min(3, 'Postal code is required'),
  country: z.string().default('South Africa'),
  businessPhone: z.string().optional(),
  businessEmail: z.string().email().optional().or(z.literal('')),
  preferredCategories: z.array(z.string()).default([]),
  preferredPaymentMethods: z.array(z.string()).default([]),
});

const supplierRegistrationSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  phone: z.string().optional(),
  companyName: z.string().min(2, 'Company name is required'),
  companyType: z.string().min(1, 'Please select a company type'),
  businessRegistrationNumber: z.string().optional(),
  taxNumber: z.string().optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  companyDescription: z.string().optional(),
  establishedYear: z.string().optional(),
  numberOfEmployees: z.string().optional(),
  annualTurnoverRange: z.string().optional(),
  streetAddress: z.string().min(5, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  stateProvince: z.string().min(2, 'State/Province is required'),
  postalCode: z.string().min(3, 'Postal code is required'),
  country: z.string().default('South Africa'),
  serviceRadiusKm: z.string().optional(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().email().optional().or(z.literal('')),
  contactPersonName: z.string().optional(),
  contactPersonTitle: z.string().optional(),
  productCategories: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  minimumOrderValue: z.string().optional(),
  acceptedPaymentMethods: z.array(z.string()).default([]),
  deliveryOptions: z.array(z.string()).default([]),
  leadTimeDays: z.string().optional(),
});

const serviceProviderRegistrationSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  phone: z.string().optional(),
  companyName: z.string().min(2, 'Company/Business name is required'),
  companyType: z.string().min(1, 'Please select a service type'),
  businessRegistrationNumber: z.string().optional(),
  taxNumber: z.string().optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  companyDescription: z.string().optional(),
  establishedYear: z.string().optional(),
  numberOfEmployees: z.string().optional(),
  streetAddress: z.string().min(5, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  stateProvince: z.string().min(2, 'State/Province is required'),
  postalCode: z.string().min(3, 'Postal code is required'),
  country: z.string().default('South Africa'),
  serviceRadiusKm: z.string().optional(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().email().optional().or(z.literal('')),
  contactPersonName: z.string().optional(),
  contactPersonTitle: z.string().optional(),
  serviceCategories: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  minimumServiceFee: z.string().optional(),
  hourlyRate: z.string().optional(),
  acceptedPaymentMethods: z.array(z.string()).default([]),
});

type BusinessFormData = z.infer<typeof businessRegistrationSchema>;
type SupplierFormData = z.infer<typeof supplierRegistrationSchema>;
type ServiceProviderFormData = z.infer<typeof serviceProviderRegistrationSchema>;

interface RegistrationFormProps {
  type: 'business' | 'supplier' | 'service_provider';
  onSuccess: () => void;
}

const businessTypes = [
  'Restaurant', 'Cafe', 'Retail Store', 'Supermarket', 'Bakery', 'Butchery', 
  'Pharmacy', 'Hardware Store', 'Convenience Store', 'Other'
];

const companyTypes = [
  'Manufacturer', 'Distributor', 'Wholesaler', 'Importer', 'Exporter', 'Other'
];

const serviceTypes = [
  'Plumbing', 'Electrical', 'Cleaning', 'Painting', 'Carpentry', 'HVAC',
  'Landscaping', 'Pest Control', 'Moving', 'Appliance Repair', 'IT Support', 'Other'
];

const productCategories = [
  'Food & Beverages', 'Electronics', 'Clothing & Textiles', 'Health & Beauty',
  'Home & Garden', 'Office Supplies', 'Industrial Equipment', 'Automotive',
  'Sports & Recreation', 'Books & Media', 'Toys & Games', 'Other'
];

const serviceCategories = [
  'Home Maintenance', 'Repairs', 'Installation', 'Cleaning & Sanitation',
  'Professional Services', 'Technical Support', 'Emergency Services', 'Massage Therapist', 'Other'
];

const paymentMethods = ['Cash', 'Credit Card', 'Bank Transfer', 'Mobile Money', 'Credit Terms'];
const deliveryOptions = ['Pickup', 'Local Delivery', 'National Shipping', 'Express Delivery'];

const TagInput = ({ 
  value, 
  onChange, 
  options, 
  placeholder 
}: { 
  value: string[]; 
  onChange: (value: string[]) => void; 
  options: string[]; 
  placeholder: string; 
}) => {
  const [inputValue, setInputValue] = useState('');

  const addTag = (tag: string) => {
    if (tag && !value.includes(tag)) {
      onChange([...value, tag]);
    }
    setInputValue('');
  };

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter(tag => tag !== tagToRemove));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 mb-2">
        {value.map((tag) => (
          <Badge key={tag} variant="secondary" className="flex items-center gap-1">
            {tag}
            <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
          </Badge>
        ))}
      </div>
      <Select value={inputValue} onValueChange={addTag}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.filter(option => !value.includes(option)).map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

const RegistrationForm: React.FC<RegistrationFormProps> = ({ type, onSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationData, setLocationData] = useState<{ latitude?: number; longitude?: number }>({});
  const [businessHours, setBusinessHours] = useState<BusinessHours>(defaultBusinessHours);
  const [publicConsent, setPublicConsent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const { toast } = useToast();

  const schema = type === 'business' ? businessRegistrationSchema : 
                 type === 'supplier' ? supplierRegistrationSchema : 
                 serviceProviderRegistrationSchema;
  const form = useForm<BusinessFormData | SupplierFormData | ServiceProviderFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      ...(type === 'business' && {
        preferredCategories: [],
        preferredPaymentMethods: [],
      }),
      ...(type === 'supplier' && {
        productCategories: [],
        certifications: [],
        acceptedPaymentMethods: [],
        deliveryOptions: [],
      }),
      ...(type === 'service_provider' && {
        serviceCategories: [],
        certifications: [],
        acceptedPaymentMethods: [],
      }),
    },
  });

  const getCurrentLocation = async () => {
    setIsLoadingLocation(true);
    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation not supported');
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });

      const { latitude, longitude } = position.coords;
      
      // Use reverse geocoding to get address with proper headers
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding service unavailable');
      }
      
      const data = await response.json();
      
      if (!data || !data.address) {
        throw new Error('Invalid geocoding response');
      }
      
      const address = data.address;

      // Update form with location data
      const street = address.road || address.street || data.display_name?.split(',')[0] || '';
      form.setValue('streetAddress', street);
      form.setValue('city', address.city || address.town || address.village || address.municipality || '');
      form.setValue('stateProvince', address.state || address.province || address.region || '');
      form.setValue('postalCode', address.postcode || '');
      
      toast({
        title: "Location detected",
        description: "Address fields have been populated with your current location.",
      });
    } catch (error) {
      toast({
        title: "Location error",
        description: "Could not detect your location. Please enter your address manually.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const onSubmit = async (data: BusinessFormData | SupplierFormData | ServiceProviderFormData) => {
    if (!termsAccepted) {
      toast({ title: 'Please accept the Terms', description: 'You must agree to the Terms of Service and Privacy Policy.', variant: 'destructive' });
      return;
    }
    setIsLoading(true);
    try {
      // Fallback geocoding if coordinates are missing
      let finalLocationData = { ...locationData };
      if (!finalLocationData.latitude || !finalLocationData.longitude) {
        try {
          const addressQuery = `${data.streetAddress}, ${data.city}, ${data.stateProvince}, ${data.country || 'South Africa'}`;
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}&limit=1`
          );
          if (response.ok) {
            const results = await response.json();
            if (results && results.length > 0) {
              finalLocationData = {
                latitude: parseFloat(results[0].lat),
                longitude: parseFloat(results[0].lon),
              };
            }
          }
        } catch (geoError) {
          console.warn('Fallback geocoding failed:', geoError);
        }
      }

      // Sign up the user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            first_name: data.firstName,
            last_name: data.lastName,
          }
        }
      });

      if (authError) {
        if (authError.message.includes('already registered') || authError.message.includes('User already registered')) {
          throw new Error('This email is already registered. Please sign in instead.');
        }
        throw authError;
      }
      if (!authData.user) throw new Error('Failed to create user');

      // Profile is automatically created by database trigger
      // Wait a moment for the trigger to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create business, supplier, or service provider profile
      if (type === 'business') {
        const businessData = data as BusinessFormData;
        const { error: businessError } = await supabase
          .from('business_profiles')
          .insert({
            user_id: authData.user.id,
            business_name: businessData.businessName,
            business_type: businessData.businessType,
            business_registration_number: businessData.businessRegistrationNumber || null,
            tax_number: businessData.taxNumber || null,
            website_url: businessData.websiteUrl || null,
            business_description: businessData.businessDescription || null,
            number_of_employees: businessData.numberOfEmployees ? parseInt(businessData.numberOfEmployees) : null,
            annual_revenue_range: businessData.annualRevenueRange || null,
            street_address: businessData.streetAddress,
            city: businessData.city,
            state_province: businessData.stateProvince,
            postal_code: businessData.postalCode,
            country: businessData.country,
            business_phone: businessData.businessPhone || null,
            business_email: businessData.businessEmail || null,
            preferred_categories: businessData.preferredCategories,
            preferred_payment_methods: businessData.preferredPaymentMethods,
            latitude: finalLocationData.latitude || null,
            longitude: finalLocationData.longitude || null,
          });

        if (businessError) throw businessError;

        // Send email notification
        try {
          await supabase.functions.invoke('send-supplier-registration', {
            body: {
              company_name: businessData.businessName,
              company_type: businessData.businessType,
              company_email: businessData.businessEmail || data.email,
              company_phone: businessData.businessPhone || data.phone || 'Not provided',
              street_address: businessData.streetAddress,
              city: businessData.city,
              state_province: businessData.stateProvince,
              postal_code: businessData.postalCode,
              contact_person_name: `${data.firstName} ${data.lastName}`,
              product_categories: businessData.preferredCategories || [],
            }
          });
        } catch (emailError) {
          console.error('Failed to send email notification:', emailError);
        }
      } else if (type === 'supplier') {
        const supplierData = data as SupplierFormData;
        const { error: supplierError } = await supabase
          .from('supplier_profiles')
          .insert({
            user_id: authData.user.id,
            company_name: supplierData.companyName,
            company_type: supplierData.companyType,
            business_registration_number: supplierData.businessRegistrationNumber || null,
            tax_number: supplierData.taxNumber || null,
            website_url: supplierData.websiteUrl || null,
            company_description: supplierData.companyDescription || null,
            established_year: supplierData.establishedYear ? parseInt(supplierData.establishedYear) : null,
            number_of_employees: supplierData.numberOfEmployees ? parseInt(supplierData.numberOfEmployees) : null,
            annual_turnover_range: supplierData.annualTurnoverRange || null,
            street_address: supplierData.streetAddress,
            city: supplierData.city,
            state_province: supplierData.stateProvince,
            postal_code: supplierData.postalCode,
            country: supplierData.country,
            service_radius_km: supplierData.serviceRadiusKm ? parseInt(supplierData.serviceRadiusKm) : 50,
            company_phone: supplierData.companyPhone || null,
            company_email: supplierData.companyEmail || null,
            contact_person_name: supplierData.contactPersonName || null,
            contact_person_title: supplierData.contactPersonTitle || null,
            product_categories: supplierData.productCategories,
            certifications: supplierData.certifications,
            minimum_order_value: supplierData.minimumOrderValue ? parseFloat(supplierData.minimumOrderValue) : null,
            accepted_payment_methods: supplierData.acceptedPaymentMethods,
            delivery_options: supplierData.deliveryOptions,
            lead_time_days: supplierData.leadTimeDays ? parseInt(supplierData.leadTimeDays) : null,
            verification_status: 'pending',
            latitude: finalLocationData.latitude || null,
            longitude: finalLocationData.longitude || null,
            operating_hours: JSON.parse(JSON.stringify(businessHours)),
            public_listing_consent: publicConsent,
          });

        if (supplierError) throw supplierError;

        // Send email notification
        try {
          await supabase.functions.invoke('send-supplier-registration', {
            body: {
              company_name: supplierData.companyName,
              company_type: supplierData.companyType,
              company_email: supplierData.companyEmail || data.email,
              company_phone: supplierData.companyPhone || data.phone || 'Not provided',
              street_address: supplierData.streetAddress,
              city: supplierData.city,
              state_province: supplierData.stateProvince,
              postal_code: supplierData.postalCode,
              contact_person_name: supplierData.contactPersonName || `${data.firstName} ${data.lastName}`,
              product_categories: supplierData.productCategories || [],
              minimum_order_value: supplierData.minimumOrderValue ? parseFloat(supplierData.minimumOrderValue) : undefined,
              service_radius_km: supplierData.serviceRadiusKm ? parseInt(supplierData.serviceRadiusKm) : undefined,
            }
          });
        } catch (emailError) {
          console.error('Failed to send email notification:', emailError);
        }
      } else if (type === 'service_provider') {
        const serviceProviderData = data as ServiceProviderFormData;
        const { error: serviceProviderError } = await supabase
          .from('service_provider_profiles')
          .insert({
            user_id: authData.user.id,
            company_name: serviceProviderData.companyName,
            company_type: serviceProviderData.companyType,
            business_registration_number: serviceProviderData.businessRegistrationNumber || null,
            tax_number: serviceProviderData.taxNumber || null,
            website_url: serviceProviderData.websiteUrl || null,
            company_description: serviceProviderData.companyDescription || null,
            established_year: serviceProviderData.establishedYear ? parseInt(serviceProviderData.establishedYear) : null,
            number_of_employees: serviceProviderData.numberOfEmployees ? parseInt(serviceProviderData.numberOfEmployees) : null,
            street_address: serviceProviderData.streetAddress,
            city: serviceProviderData.city,
            state_province: serviceProviderData.stateProvince,
            postal_code: serviceProviderData.postalCode,
            country: serviceProviderData.country,
            service_radius_km: serviceProviderData.serviceRadiusKm ? parseInt(serviceProviderData.serviceRadiusKm) : 50,
            company_phone: serviceProviderData.companyPhone || null,
            company_email: serviceProviderData.companyEmail || null,
            contact_person_name: serviceProviderData.contactPersonName || null,
            contact_person_title: serviceProviderData.contactPersonTitle || null,
            service_categories: serviceProviderData.serviceCategories,
            certifications: serviceProviderData.certifications,
            minimum_service_fee: serviceProviderData.minimumServiceFee ? parseFloat(serviceProviderData.minimumServiceFee) : null,
            hourly_rate: serviceProviderData.hourlyRate ? parseFloat(serviceProviderData.hourlyRate) : null,
            accepted_payment_methods: serviceProviderData.acceptedPaymentMethods,
            verification_status: 'pending',
            latitude: finalLocationData.latitude || null,
            longitude: finalLocationData.longitude || null,
            operating_hours: JSON.parse(JSON.stringify(businessHours)),
            public_listing_consent: publicConsent,
          });

        if (serviceProviderError) throw serviceProviderError;

        // Send email notification
        try {
          await supabase.functions.invoke('send-supplier-registration', {
            body: {
              company_name: serviceProviderData.companyName,
              company_type: serviceProviderData.companyType,
              company_email: serviceProviderData.companyEmail || data.email,
              company_phone: serviceProviderData.companyPhone || data.phone || 'Not provided',
              street_address: serviceProviderData.streetAddress,
              city: serviceProviderData.city,
              state_province: serviceProviderData.stateProvince,
              postal_code: serviceProviderData.postalCode,
              contact_person_name: serviceProviderData.contactPersonName || `${data.firstName} ${data.lastName}`,
              product_categories: serviceProviderData.serviceCategories || [],
              minimum_order_value: serviceProviderData.minimumServiceFee ? parseFloat(serviceProviderData.minimumServiceFee) : undefined,
              service_radius_km: serviceProviderData.serviceRadiusKm ? parseInt(serviceProviderData.serviceRadiusKm) : undefined,
            }
          });
        } catch (emailError) {
          console.error('Failed to send email notification:', emailError);
        }
      }

      toast({
        title: "Registration successful!",
        description: `Your ${type === 'service_provider' ? 'service provider' : type} account has been created. You can now sign in.`,
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Registration failed",
        description: error.message || 'An error occurred during registration',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>
          {type === 'business' ? 'Register Your Business' : 
           type === 'supplier' ? 'Register as Supplier' : 
           'Register as Service Provider'}
        </CardTitle>
        <CardDescription>
          {type === 'business' 
            ? 'Connect with suppliers and streamline your procurement process'
            : type === 'supplier'
            ? 'Join our marketplace and reach more customers'
            : 'Offer your services to businesses and individuals'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="john@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="Minimum 8 characters" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="+27 12 345 6789" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Company Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">
                {type === 'business' ? 'Business Information' : 'Company Information'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name={type === 'business' ? 'businessName' : 'companyName'}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{type === 'business' ? 'Business Name' : 'Company Name'}</FormLabel>
                      <FormControl>
                        <Input placeholder={type === 'business' ? 'Your Business Name' : 'Your Company Name'} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={type === 'business' ? 'businessType' : 'companyType'}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {type === 'business' ? 'Business Type' : 
                         type === 'supplier' ? 'Company Type' : 'Service Type'}
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={`Select ${type === 'business' ? 'business' : type === 'supplier' ? 'company' : 'service'} type`} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(type === 'business' ? businessTypes : 
                            type === 'supplier' ? companyTypes : serviceTypes).map((item) => (
                            <SelectItem key={item} value={item}>
                              {item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="businessRegistrationNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Registration Number (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Business registration number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="taxNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax Number (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="VAT/Tax number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="websiteUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name={type === 'business' ? 'businessDescription' : 'companyDescription'}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={`Tell us about your ${type === 'business' ? 'business' : 'company'}...`} 
                        className="min-h-[80px]" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Address Information */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Address Information</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={getCurrentLocation}
                  disabled={isLoadingLocation}
                  className="flex items-center gap-2"
                >
                  <MapPin className="h-4 w-4" />
                  {isLoadingLocation ? 'Detecting...' : 'Use Current Location'}
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4">
                <FormField
                  control={form.control}
                  name="streetAddress"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormControl>
                        <AddressAutocomplete
                          value={field.value}
                          onChange={field.onChange}
                          onAddressSelect={(address) => {
                            form.setValue('streetAddress', address.streetAddress);
                            form.setValue('city', address.city);
                            form.setValue('stateProvince', address.state);
                            form.setValue('postalCode', address.postalCode);
                            form.setValue('country', address.country);
                            setLocationData({
                              latitude: address.latitude,
                              longitude: address.longitude,
                            });
                          }}
                          label="Street Address"
                          placeholder="Start typing your address..."
                          error={fieldState.error?.message}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input placeholder="Johannesburg" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="stateProvince"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State/Province</FormLabel>
                        <FormControl>
                          <Input placeholder="Gauteng" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="postalCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Postal Code</FormLabel>
                        <FormControl>
                          <Input placeholder="2000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Additional fields for suppliers */}
            {type !== 'business' && (
              <>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Service Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="serviceRadiusKm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Radius (km)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="50" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {type === 'supplier' && (
                      <FormField
                        control={form.control}
                        name="leadTimeDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lead Time (days)</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="7" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    {type === 'service_provider' && (
                      <>
                        <FormField
                          control={form.control}
                          name="minimumServiceFee"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Minimum Service Fee (Optional)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="500" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="hourlyRate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Hourly Rate (Optional)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="350" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">
                    {type === 'supplier' ? 'Product Categories' : 'Service Categories'}
                  </h3>
                  <FormField
                    control={form.control}
                    name={type === 'supplier' ? 'productCategories' : 'serviceCategories'}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {type === 'supplier' ? 'What products do you supply?' : 'What services do you provide?'}
                        </FormLabel>
                        <FormControl>
                          <TagInput
                            value={field.value || []}
                            onChange={field.onChange}
                            options={type === 'supplier' ? productCategories : serviceCategories}
                            placeholder={`Select ${type === 'supplier' ? 'product' : 'service'} categories`}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </>
            )}

            {/* Preferences */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Preferences</h3>
              <FormField
                control={form.control}
                name={type === 'business' ? 'preferredPaymentMethods' : 'acceptedPaymentMethods'}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {type === 'business' ? 'Preferred Payment Methods' : 'Accepted Payment Methods'}
                    </FormLabel>
                    <FormControl>
                      <TagInput
                        value={field.value || []}
                        onChange={field.onChange}
                        options={paymentMethods}
                        placeholder="Select payment methods"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {type === 'business' && (
                <FormField
                  control={form.control}
                  name="preferredCategories"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Product Categories</FormLabel>
                      <FormControl>
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          options={productCategories}
                          placeholder="Select categories you're interested in"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {type === 'supplier' && (
                <FormField
                  control={form.control}
                  name="deliveryOptions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delivery Options</FormLabel>
                      <FormControl>
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          options={deliveryOptions}
                          placeholder="Select delivery options"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Business Hours - Only for suppliers and service providers */}
            {(type === 'supplier' || type === 'service_provider') && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Business Hours
                </h3>
                <p className="text-sm text-muted-foreground">
                  Set your operating hours. Customers won't be able to book appointments outside these hours.
                </p>
                <BusinessHoursInput 
                  value={businessHours} 
                  onChange={setBusinessHours}
                  compact
                />
              </div>
            )}

            {/* Consent & Terms */}
            {(type === 'supplier' || type === 'service_provider') && (
              <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Checkbox checked={publicConsent} onCheckedChange={(v) => setPublicConsent(!!v)} className="mt-0.5" />
                  <span className="text-sm">
                    <span className="font-medium">List my business publicly.</span>{' '}
                    I consent to my business profile (name, services, location area, photos, and ratings) being displayed publicly on SupplyLink so customers can find and book me. You can change this any time in your dashboard.
                  </span>
                </label>
              </div>
            )}
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox checked={termsAccepted} onCheckedChange={(v) => setTermsAccepted(!!v)} className="mt-0.5" />
                <span className="text-sm">
                  I agree to the <a href="/terms" target="_blank" className="text-primary underline">Terms of Service</a> and{' '}
                  <a href="/privacy" target="_blank" className="text-primary underline">Privacy Policy</a>.
                </span>
              </label>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading || !termsAccepted}>
              {isLoading ? 'Creating Account...' : `Register ${
                type === 'business' ? 'Business' :
                type === 'supplier' ? 'as Supplier' :
                'as Service Provider'
              }`}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default RegistrationForm;