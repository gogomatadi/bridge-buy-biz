import React from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import HomeServicesSection from '@/components/HomeServicesSection';
import CategoryGrid from '@/components/CategoryGrid';
import FeaturedSuppliers from '@/components/FeaturedSuppliers';
import Footer from '@/components/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Hero />
      <HomeServicesSection />
      <CategoryGrid />
      <FeaturedSuppliers />
      <Footer />
    </div>
  );
};

export default Index;
