import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Star, Phone, Mail, Clock, Package, Search, Filter, LogIn, Sparkles, Map, List } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Session } from '@supabase/supabase-js';
import SponsoredBanner from './SponsoredBanner';
import { SuppliersMapView } from './SuppliersMapViewLazy';
import { fuzzyMatch, fuzzyMatchArray } from '@/lib/fuzzyMatch';

interface Supplier {
  id: string;
  company_name: string;
  company_type: string;
  company_description: string | null;
  city: string;
  state_province: string;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number | null;
  product_categories: string[] | null;
  service_areas: string[] | null;
  overall_rating: number | null;
  total_orders: number | null;
  response_time_hours: number | null;
  lead_time_days: number | null;
  company_phone: string | null;
  company_email: string | null;
  delivery_options: string[] | null;
  accepted_payment_methods: string[] | null;
  minimum_order_value: number | null;
  distance?: number;
  is_promoted?: boolean;
}

interface SupplierSearchProps {
  userLocation?: { latitude: number; longitude: number };
  initialCategory?: string;
  initialSearch?: string;
}

// South African provinces with their cities/areas
const SA_PROVINCES: Record<string, string[]> = {
  'Eastern Cape': ['Port Elizabeth', 'East London', 'Mthatha', 'Grahamstown', 'Uitenhage', 'Queenstown', 'King William\'s Town'],
  'Free State': ['Bloemfontein', 'Welkom', 'Kroonstad', 'Bethlehem', 'Sasolburg', 'Phuthaditjhaba', 'Parys'],
  'Gauteng': ['Johannesburg', 'Pretoria', 'Soweto', 'Sandton', 'Midrand', 'Centurion', 'Randburg', 'Roodepoort', 'Benoni', 'Boksburg', 'Kempton Park', 'Germiston', 'Springs', 'Alberton', 'Krugersdorp'],
  'KwaZulu-Natal': ['Durban', 'Pietermaritzburg', 'Newcastle', 'Richards Bay', 'Ladysmith', 'Pinetown', 'Umhlanga', 'Ballito', 'Amanzimtoti', 'Port Shepstone'],
  'Limpopo': ['Polokwane', 'Tzaneen', 'Thohoyandou', 'Mokopane', 'Phalaborwa', 'Louis Trichardt', 'Musina', 'Lephalale', 'Bela-Bela'],
  'Mpumalanga': ['Nelspruit', 'Witbank', 'Secunda', 'Middelburg', 'Ermelo', 'Standerton', 'Barberton', 'White River', 'Hazyview'],
  'Northern Cape': ['Kimberley', 'Upington', 'Springbok', 'De Aar', 'Kathu', 'Kuruman', 'Postmasburg'],
  'North West': ['Rustenburg', 'Klerksdorp', 'Potchefstroom', 'Mahikeng', 'Brits', 'Hartbeespoort', 'Vryburg', 'Lichtenburg'],
  'Western Cape': ['Cape Town', 'Stellenbosch', 'Paarl', 'George', 'Knysna', 'Mossel Bay', 'Worcester', 'Somerset West', 'Hermanus', 'Franschhoek', 'Camps Bay', 'Sea Point', 'Constantia']
};

const SupplierSearch: React.FC<SupplierSearchProps> = ({ userLocation, initialCategory, initialSearch }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [locationSearch, setLocationSearch] = useState('');
  const [maxDistance, setMaxDistance] = useState<number>(50);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [userCurrentLocation, setUserCurrentLocation] = useState<{ latitude: number; longitude: number } | undefined>();
  const { toast } = useToast();

  // Check authentication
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

  // Get user's current location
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
          maximumAge: 600000
        });
      });

      const { latitude, longitude } = position.coords;
      setUserCurrentLocation({ latitude, longitude });
      await fetchSuppliersWithDistance(latitude, longitude);
      
      toast({
        title: "Location detected",
        description: "Showing suppliers near your current location.",
      });
    } catch (error) {
      toast({
        title: "Location error",
        description: "Could not detect your location. Showing all suppliers.",
        variant: "destructive",
      });
      await fetchSuppliers();
    } finally {
      setIsLoadingLocation(false);
    }
  };

  // Fetch suppliers from database
  const fetchSuppliers = async () => {
    setIsLoading(true);
    try {
      // Fetch all suppliers
      const { data: suppliersData, error: suppliersError } = await supabase
        .from('supplier_profiles')
        .select('*')
        .eq('verification_status', 'approved')
        .order('overall_rating', { ascending: false });

      if (suppliersError) throw suppliersError;

      // Fetch active promotions
      const { data: promotionsData } = await supabase
        .from('promotions')
        .select('supplier_id')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString());

      const promotedSupplierIds = new Set(promotionsData?.map(p => p.supplier_id) || []);

      // Mark promoted suppliers and sort them to the top
      const suppliersWithPromotion = (suppliersData || [])
        .map(supplier => ({
          ...supplier,
          is_promoted: promotedSupplierIds.has(supplier.id)
        }))
        .sort((a, b) => {
          if (a.is_promoted && !b.is_promoted) return -1;
          if (!a.is_promoted && b.is_promoted) return 1;
          return b.overall_rating - a.overall_rating;
        });
      
      setSuppliers(suppliersWithPromotion);
      setFilteredSuppliers(suppliersWithPromotion);
    } catch (error: any) {
      toast({
        title: "Error fetching suppliers",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch suppliers with distance calculation
  const fetchSuppliersWithDistance = async (userLat: number, userLng: number) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('supplier_profiles')
        .select('*')
        .eq('verification_status', 'approved')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);

      if (error) throw error;

      // Fetch active promotions
      const { data: promotionsData } = await supabase
        .from('promotions')
        .select('supplier_id')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString());

      const promotedSupplierIds = new Set(promotionsData?.map(p => p.supplier_id) || []);
      
      // Calculate distances and filter by radius
      const suppliersWithDistance = (data || [])
        .map(supplier => {
          if (supplier.latitude && supplier.longitude) {
            const distance = calculateDistance(
              userLat, userLng,
              parseFloat(supplier.latitude.toString()), parseFloat(supplier.longitude.toString())
            );
            return { 
              ...supplier, 
              distance,
              is_promoted: promotedSupplierIds.has(supplier.id)
            };
          }
          return {
            ...supplier,
            is_promoted: promotedSupplierIds.has(supplier.id)
          };
        })
        .filter((supplier: any) => !supplier.distance || supplier.distance <= maxDistance)
        .sort((a: any, b: any) => {
          // Promoted suppliers first
          if (a.is_promoted && !b.is_promoted) return -1;
          if (!a.is_promoted && b.is_promoted) return 1;
          
          // Then by distance
          if (a.distance && b.distance) return a.distance - b.distance;
          if (a.distance) return -1;
          if (b.distance) return 1;
          return b.overall_rating - a.overall_rating;
        });

      setSuppliers(suppliersWithDistance);
      setFilteredSuppliers(suppliersWithDistance);
    } catch (error: any) {
      toast({
        title: "Error fetching suppliers",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate distance between two points (Haversine formula)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Get cities/areas available in selected province from actual data
  const getAreasInProvince = (province: string): string[] => {
    if (province === 'all') return [];
    
    const areasFromData = suppliers
      .filter(supplier => supplier.state_province === province)
      .map(supplier => supplier.city)
      .filter((city, index, self) => self.indexOf(city) === index)
      .sort();
    
    // Combine with predefined areas
    const predefinedAreas = SA_PROVINCES[province] || [];
    const allAreas = [...new Set([...areasFromData, ...predefinedAreas])].sort();
    
    return allAreas;
  };

  // Reset area when province changes
  useEffect(() => {
    setSelectedArea('all');
  }, [selectedProvince]);

  // Filter suppliers based on search criteria
  useEffect(() => {
    let filtered = suppliers;

    if (searchTerm) {
      filtered = filtered.filter(supplier =>
        supplier.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        supplier.company_description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        supplier.product_categories?.some(cat => 
          cat.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(supplier =>
        supplier.product_categories?.includes(selectedCategory)
      );
    }

    // Filter by province
    if (selectedProvince && selectedProvince !== 'all') {
      filtered = filtered.filter(supplier => 
        supplier.state_province === selectedProvince
      );
    }

    // Filter by city/area within province
    if (selectedArea && selectedArea !== 'all') {
      filtered = filtered.filter(supplier => 
        supplier.city === selectedArea ||
        supplier.service_areas?.some(area => area.toLowerCase().includes(selectedArea.toLowerCase()))
      );
    }

    // Filter by location search text with fuzzy matching (85% accuracy)
    if (locationSearch.trim()) {
      filtered = filtered.filter(supplier =>
        fuzzyMatch(locationSearch, supplier.city, 85) ||
        fuzzyMatch(locationSearch, supplier.state_province, 85) ||
        (supplier.service_areas && fuzzyMatchArray(locationSearch, supplier.service_areas, 85))
      );
    }

    setFilteredSuppliers(filtered);
  }, [searchTerm, selectedCategory, selectedProvince, selectedArea, locationSearch, suppliers]);

  // Get unique categories from all suppliers
  const categories = Array.from(
    new Set(suppliers.flatMap(supplier => supplier.product_categories || []))
  ).filter(Boolean).sort();

  useEffect(() => {
    if (userLocation) {
      fetchSuppliersWithDistance(userLocation.latitude, userLocation.longitude);
    } else {
      fetchSuppliers();
    }
  }, [userLocation, maxDistance]);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialSearch) {
      setSearchTerm(initialSearch);
    }
  }, [initialSearch]);

  // If not authenticated, show sign-in prompt

  return (
    <div className="space-y-6">
      {/* Sponsored Banner */}
      <SponsoredBanner />

      {/* Search and Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Find Suppliers
          </CardTitle>
          <CardDescription>
            Search for verified suppliers based on location, category, and other criteria
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search by company name, description, or products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Button
              onClick={getCurrentLocation}
              disabled={isLoadingLocation}
              variant="outline"
              className="flex items-center gap-2"
            >
              <MapPin className="h-4 w-4" />
              {isLoadingLocation ? 'Detecting...' : 'Use My Location'}
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedProvince} onValueChange={setSelectedProvince}>
              <SelectTrigger>
                <SelectValue placeholder="All Provinces" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {Object.keys(SA_PROVINCES).map((province) => (
                  <SelectItem key={province} value={province}>
                    {province}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select 
              value={selectedArea} 
              onValueChange={setSelectedArea}
              disabled={selectedProvince === 'all'}
            >
              <SelectTrigger>
                <SelectValue placeholder={selectedProvince === 'all' ? 'Select province first' : 'All Cities/Areas'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities/Areas</SelectItem>
                {getAreasInProvince(selectedProvince).map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <span className="text-sm whitespace-nowrap">Max Distance:</span>
              <Select value={maxDistance.toString()} onValueChange={(value) => setMaxDistance(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 km</SelectItem>
                  <SelectItem value="25">25 km</SelectItem>
                  <SelectItem value="50">50 km</SelectItem>
                  <SelectItem value="100">100 km</SelectItem>
                  <SelectItem value="500">500 km</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Location Search Input */}
          <div className="pt-2">
            <Input
              placeholder="Search location (city, suburb, area)..."
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isLoading ? 'Loading...' : `${filteredSuppliers.length} Supplier${filteredSuppliers.length !== 1 ? 's' : ''} Found`}
          </h2>
          <div className="flex items-center gap-2">
            {filteredSuppliers.length > 0 && (
              <Badge variant="outline">
                Showing verified suppliers only
              </Badge>
            )}
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'list' | 'map')}>
              <TabsList>
                <TabsTrigger value="list">
                  <List className="h-4 w-4 mr-1" />
                  List
                </TabsTrigger>
                <TabsTrigger value="map">
                  <Map className="h-4 w-4 mr-1" />
                  Map
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {viewMode === 'map' ? (
          <React.Suspense fallback={<div className="h-[600px] flex items-center justify-center">Loading map...</div>}>
            <SuppliersMapView suppliers={filteredSuppliers} userLocation={userCurrentLocation} />
          </React.Suspense>
        ) : (
          <>
            {/* Supplier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSuppliers.map((supplier) => (
            <Card 
              key={supplier.id} 
              className={`hover:shadow-lg transition-shadow ${
                supplier.is_promoted ? 'border-2 border-primary shadow-primary/20' : ''
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle className="text-lg">{supplier.company_name}</CardTitle>
                      {supplier.is_promoted && (
                        <Badge className="bg-gradient-to-r from-primary to-accent">
                          <Sparkles className="h-3 w-3 mr-1" />
                          Featured
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="flex items-center gap-1">
                      <Badge variant="secondary">{supplier.company_type}</Badge>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                    <span className="text-sm font-medium">{(supplier.overall_rating ?? 0).toFixed(1)}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{supplier.city}, {supplier.state_province}</span>
                  {supplier.distance && (
                    <Badge variant="outline" className="ml-auto">
                      {supplier.distance.toFixed(1)} km away
                    </Badge>
                  )}
                </div>

                {supplier.company_description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {supplier.company_description}
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Package className="h-4 w-4" />
                    <span className="font-medium">Products:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {supplier.product_categories.slice(0, 3).map((category) => (
                      <Badge key={category} variant="outline" className="text-xs">
                        {category}
                      </Badge>
                    ))}
                    {supplier.product_categories.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{supplier.product_categories.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{supplier.lead_time_days || 'N/A'} days</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Package className="h-4 w-4" />
                    <span>{supplier.total_orders} orders</span>
                  </div>
                </div>

                {supplier.minimum_order_value && (
                  <div className="text-sm">
                    <span className="font-medium">Min Order:</span> R{supplier.minimum_order_value.toFixed(2)}
                  </div>
                )}

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => window.location.href = `mailto:${supplier.company_email}`}
                  >
                    <Mail className="h-4 w-4 mr-1" />
                    Contact
                  </Button>
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={() => navigate(`/supplier/${supplier.id}`)}
                  >
                    View Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredSuppliers.length === 0 && !isLoading && (
          <Card className="text-center py-12">
            <CardContent>
              <Filter className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No suppliers found</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Try adjusting your search criteria or expanding your search radius.
              </p>
            </CardContent>
          </Card>
        )}
          </>
        )}
      </div>
    </div>
  );
};

export default SupplierSearch;