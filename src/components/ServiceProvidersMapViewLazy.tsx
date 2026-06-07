import { lazy } from 'react';

// Lazy load the map component to avoid SSR and initialization issues
const ServiceProvidersMapView = lazy(() => import('./ServiceProvidersMapView'));

export { ServiceProvidersMapView };
