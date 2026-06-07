import React, { Suspense } from 'react';
import { Card } from '@/components/ui/card';
import { MapPin } from 'lucide-react';

interface MapWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const MapWrapper: React.FC<MapWrapperProps> = ({ 
  children, 
  fallback = (
    <Card className="w-full h-[600px] flex items-center justify-center">
      <div className="text-center text-muted-foreground">
        <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50 animate-pulse" />
        <p>Loading map...</p>
      </div>
    </Card>
  )
}) => {
  return (
    <Suspense fallback={fallback}>
      {children}
    </Suspense>
  );
};
