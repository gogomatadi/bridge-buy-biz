import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import SupplierSearch from '@/components/SupplierSearch';
import Footer from '@/components/Footer';

const Dashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialCategory, setInitialCategory] = useState<string>('');
  const [initialSearch, setInitialSearch] = useState<string>('');
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | undefined>();

  useEffect(() => {
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const view = searchParams.get('view');
    
    if (category) {
      setInitialCategory(category);
    }
    if (search) {
      setInitialSearch(search);
    }
    
    // Reset view parameter if it's set to map (to prevent persistence issues)
    if (view === 'map') {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('view', 'list');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="mb-4">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Supplier Directory
            </h1>
            <p className="text-muted-foreground">
              Find and connect with verified suppliers for your business needs
            </p>
          </div>
        </div>
        <SupplierSearch 
          initialCategory={initialCategory} 
          initialSearch={initialSearch}
          userLocation={userLocation}
        />
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;