import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Fix for default marker icon issue with Leaflet and webpack
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface ServiceProvider {
  id: string;
  company_name: string;
  company_type: string;
  city: string;
  state_province: string;
  latitude: number;
  longitude: number;
  overall_rating: number | null;
  is_verified?: boolean;
  distance?: number;
}

interface ServiceProvidersMapViewProps {
  providers: ServiceProvider[];
  userLocation?: { latitude: number; longitude: number };
}

const ServiceProvidersMapView = ({ providers, userLocation }: ServiceProvidersMapViewProps) => {
  const navigate = useNavigate();
  
  // Filter providers with valid coordinates
  const validProviders = providers.filter(
    p => p.latitude && p.longitude && !isNaN(p.latitude) && !isNaN(p.longitude)
  );

  if (validProviders.length === 0) {
    return (
      <Card className="w-full h-[600px] flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No service providers with location data available</p>
        </div>
      </Card>
    );
  }

  // Calculate center point
  const centerLat = userLocation 
    ? userLocation.latitude 
    : validProviders.reduce((sum, p) => sum + parseFloat(p.latitude.toString()), 0) / validProviders.length;

  const centerLng = userLocation
    ? userLocation.longitude
    : validProviders.reduce((sum, p) => sum + parseFloat(p.longitude.toString()), 0) / validProviders.length;

  return (
    <Card className="w-full h-[600px] overflow-hidden">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={userLocation ? 11 : 9}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* User location marker */}
        {userLocation && (
          <Marker position={[userLocation.latitude, userLocation.longitude]}>
            <Popup>
              <div className="text-center">
                <p className="font-semibold">Your Location</p>
                <MapPin className="h-4 w-4 mx-auto mt-1 text-primary" />
              </div>
            </Popup>
          </Marker>
        )}

        {/* Provider markers */}
        {validProviders.map((provider) => (
          <Marker
            key={provider.id}
            position={[
              parseFloat(provider.latitude.toString()),
              parseFloat(provider.longitude.toString())
            ]}
          >
            <Popup>
              <div className="min-w-[200px]">
                <div className="space-y-2">
                  <div>
                    <div className="font-semibold">{provider.company_name}</div>
                    {provider.overall_rating !== null && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Star className="h-3 w-3 text-yellow-500 fill-current" />
                        {provider.overall_rating.toFixed(1)}
                      </div>
                    )}
                  </div>
                  
                  {provider.is_verified && (
                    <Badge variant="default" className="text-xs">Verified</Badge>
                  )}
                  
                  <div className="text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {provider.city}, {provider.state_province}
                    </div>
                    {provider.distance && (
                      <div className="mt-1">
                        Distance: {provider.distance.toFixed(1)} km
                      </div>
                    )}
                  </div>
                  
                  <Button 
                    size="sm" 
                    className="w-full"
                    onClick={() => navigate(`/provider/${provider.id}`)}
                  >
                    View Profile
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </Card>
  );
};

export default ServiceProvidersMapView;
