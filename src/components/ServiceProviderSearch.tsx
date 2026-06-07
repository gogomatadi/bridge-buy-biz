import React, { useState, useEffect, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, MapPin, Star, Phone, Mail, Clock, DollarSign, Map, List } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { fuzzyMatch, fuzzyMatchArray } from '@/lib/fuzzyMatch';
import { Session } from '@supabase/supabase-js';
import { ServiceProvidersMapView } from './ServiceProvidersMapViewLazy';

interface ServiceProvider {
  id: string;
  company_name: string;
  company_type: string;
  company_description: string | null;
  city: string;
  state_province: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  service_categories: string[] | null;
  service_areas: string[] | null;
  overall_rating: number | null;
  hourly_rate: number | null;
  minimum_service_fee: number | null;
  company_phone: string | null;
  company_email: string | null;
  response_time_hours: number | null;
  certifications: string[] | null;
  is_verified: boolean | null;
  distance?: number;
}

interface ServiceProviderSearchProps {
  userLocation?: { latitude: number; longitude: number };
  initialCategory?: string;
  initialSearch?: string;
}

const STATIC_SERVICE_CATEGORIES = [
  'Home Maintenance', 'Repairs', 'Installation', 'Cleaning & Sanitation',
  'Professional Services', 'Technical Support', 'Emergency Services', 'Massage Therapist', 'Other'
];

const SA_PROVINCES = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'Northern Cape',
  'North West',
  'Western Cape'
];

const ServiceProviderSearch: React.FC<ServiceProviderSearchProps> = ({ userLocation, initialCategory, initialSearch }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [filteredProviders, setFilteredProviders] = useState<ServiceProvider[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [locationSearch, setLocationSearch] = useState('');
  const [maxDistance, setMaxDistance] = useState<number>(50);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProviders = async () => {
    setIsLoading(true);
    try {
      const { data: providersData, error } = await supabase
        .from('service_provider_profiles')
        .select('*')
        .eq('verification_status', 'approved')
        .order('overall_rating', { ascending: false });

      if (error) throw error;

      const providersWithData = (providersData || []).map(provider => ({
        ...provider,
        distance: userLocation && provider.latitude && provider.longitude 
          ? calculateDistance(
              userLocation.latitude,
              userLocation.longitude,
              provider.latitude,
              provider.longitude
            )
          : undefined
      }));
      
      setProviders(providersWithData);
      setFilteredProviders(providersWithData);
    } catch (error: any) {
      toast({
        title: "Error fetching providers",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  useEffect(() => {
    fetchProviders();
  }, [userLocation]);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
    if (initialSearch) {
      setSearchTerm(initialSearch);
    }
  }, [initialCategory, initialSearch]);

  useEffect(() => {
    let filtered = [...providers];

    if (searchTerm) {
      filtered = filtered.filter(provider =>
        provider.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        provider.company_description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        provider.service_categories?.some(cat => cat.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(provider =>
        provider.service_categories?.includes(selectedCategory)
      );
    }

    // Filter by province
    if (selectedProvince && selectedProvince !== 'all') {
      filtered = filtered.filter(provider => provider.state_province === selectedProvince);
    }

    // Filter by specific area (city)
    if (selectedArea && selectedArea !== 'all') {
      filtered = filtered.filter(provider => provider.city === selectedArea);
    }

    // Filter by location search text with fuzzy matching (85% accuracy)
    if (locationSearch.trim()) {
      filtered = filtered.filter(provider =>
        fuzzyMatch(locationSearch, provider.city, 85) ||
        fuzzyMatch(locationSearch, provider.state_province, 85) ||
        (provider.service_areas && fuzzyMatchArray(locationSearch, provider.service_areas, 85))
      );
    }

    if (userLocation && maxDistance) {
      filtered = filtered.filter(provider =>
        !provider.distance || provider.distance <= maxDistance
      );
    }

    setFilteredProviders(filtered);
  }, [searchTerm, selectedCategory, selectedProvince, selectedArea, locationSearch, maxDistance, providers, userLocation]);

  // Reset area when province changes
  useEffect(() => {
    setSelectedArea('all');
  }, [selectedProvince]);

  const uniqueCategories = Array.from(
    new Set([...STATIC_SERVICE_CATEGORIES, ...providers.flatMap(p => p.service_categories || [])])
  ).sort();

  // Get cities/areas for selected province
  const areasInProvince = selectedProvince !== 'all' 
    ? Array.from(new Set(
        providers
          .filter(p => p.state_province === selectedProvince)
          .map(p => p.city)
      )).sort()
    : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Search Services on Demand</CardTitle>
              <CardDescription>Find the right service professional for your needs</CardDescription>
            </div>
            <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'list' | 'map')}>
              <TabsList>
                <TabsTrigger value="list" className="flex items-center gap-2">
                  <List className="h-4 w-4" />
                  List
                </TabsTrigger>
                <TabsTrigger value="map" className="flex items-center gap-2">
                  <Map className="h-4 w-4" />
                  Map
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {uniqueCategories.map(category => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedProvince} onValueChange={setSelectedProvince}>
              <SelectTrigger>
                <SelectValue placeholder="Select Province" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {SA_PROVINCES.map(province => (
                  <SelectItem key={province} value={province}>
                    {province}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedProvince !== 'all' && areasInProvince.length > 0 && (
              <Select value={selectedArea} onValueChange={setSelectedArea}>
                <SelectTrigger>
                  <SelectValue placeholder="Select City/Area" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas in {selectedProvince}</SelectItem>
                  {areasInProvince.map(area => (
                    <SelectItem key={area} value={area}>
                      {area}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {userLocation && (
              <Select value={maxDistance.toString()} onValueChange={(value) => setMaxDistance(Number(value))}>
                <SelectTrigger>
                  <SelectValue placeholder="Distance" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">Within 10 km</SelectItem>
                  <SelectItem value="25">Within 25 km</SelectItem>
                  <SelectItem value="50">Within 50 km</SelectItem>
                  <SelectItem value="100">Within 100 km</SelectItem>
                  <SelectItem value="999999">Any distance</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Location search input */}
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Type to search for a city, suburb or area..."
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <div className="text-sm text-muted-foreground mb-4">
        Found {filteredProviders.length} service provider(s)
      </div>

      {viewMode === 'map' ? (
        <Suspense fallback={
          <Card className="w-full h-[600px] flex items-center justify-center">
            <p className="text-muted-foreground">Loading map...</p>
          </Card>
        }>
          <ServiceProvidersMapView 
            providers={filteredProviders} 
            userLocation={userLocation}
          />
        </Suspense>
      ) : isLoading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading service providers...</p>
        </div>
      ) : filteredProviders.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No service providers found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProviders.map((provider) => (
            <Card key={provider.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{provider.company_name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />
                      {provider.city}, {provider.state_province}
                      {provider.distance && (
                        <span className="ml-2 text-xs">({provider.distance.toFixed(1)} km away)</span>
                      )}
                    </CardDescription>
                  </div>
                  {provider.is_verified && (
                    <Badge variant="default" className="ml-2">Verified</Badge>
                  )}
                </div>
                {provider.overall_rating !== null && (
                  <div className="flex items-center gap-1 mt-2">
                    <Star className="h-4 w-4 fill-primary text-primary" />
                    <span className="font-medium">{provider.overall_rating.toFixed(1)}</span>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {provider.company_description || 'Professional service provider'}
                </p>

                {provider.service_categories && provider.service_categories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {provider.service_categories.slice(0, 3).map((category, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {category}
                      </Badge>
                    ))}
                    {provider.service_categories.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{provider.service_categories.length - 3} more
                      </Badge>
                    )}
                  </div>
                )}

                <div className="space-y-1 text-sm">
                  {provider.hourly_rate && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      <span>R{provider.hourly_rate}/hour</span>
                    </div>
                  )}
                  {provider.response_time_hours && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>Responds in {provider.response_time_hours}h</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  {provider.company_phone && (
                    <Button variant="outline" size="sm" className="flex-1">
                      <Phone className="h-4 w-4 mr-1" />
                      Call
                    </Button>
                  )}
                  {provider.company_email && (
                    <Button variant="outline" size="sm" className="flex-1">
                      <Mail className="h-4 w-4 mr-1" />
                      Email
                    </Button>
                  )}
                </div>

                <Button className="w-full" onClick={() => navigate(`/provider/${provider.id}`)}>
                  View Profile
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ServiceProviderSearch;
