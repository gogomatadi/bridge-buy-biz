import { lazy } from 'react';

// Lazy load the map component to avoid SSR and initialization issues
const SuppliersMapView = lazy(() => import('./SuppliersMapView'));

export { SuppliersMapView };
