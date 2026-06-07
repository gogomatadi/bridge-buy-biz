import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, TrendingUp, Users, Package } from 'lucide-react';
import heroImage from '@/assets/hero-marketplace.jpg';

const Hero = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/suppliers?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <section className="relative bg-gradient-to-r from-primary to-primary-hover text-hero-text overflow-hidden">
      <div className="absolute inset-0 bg-black/20"></div>
      <div className="relative container mx-auto px-4 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <h1 className="text-5xl lg:text-6xl font-heading font-bold leading-tight">
              Products & Services. <br />
              <span className="text-accent">All in One Place.</span>
            </h1>
            <p className="text-xl opacity-90 max-w-lg">
              Connect with trusted suppliers and on-demand service providers. 
              Source products, book services, and grow your business with reliable partners.
            </p>
            
            {/* Search CTA */}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="What are you looking for?"
                  className="pl-10 h-12 bg-background/95 backdrop-blur-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button type="submit" variant="hero" size="lg" className="h-12">
                Search Now
              </Button>
            </form>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
              <div className="text-center">
                <Package className="h-8 w-8 mx-auto mb-2 text-accent" />
                <div className="text-2xl font-bold">10K+</div>
                <div className="text-sm opacity-80">Products</div>
              </div>
              <div className="text-center">
                <TrendingUp className="h-8 w-8 mx-auto mb-2 text-accent" />
                <div className="text-2xl font-bold">8K+</div>
                <div className="text-sm opacity-80">Services</div>
              </div>
              <div className="text-center">
                <Users className="h-8 w-8 mx-auto mb-2 text-accent" />
                <div className="text-2xl font-bold">1.2K+</div>
                <div className="text-sm opacity-80">Service on Demand</div>
              </div>
            </div>
          </div>

          <div className="hidden lg:block">
            <img
              src={heroImage}
              alt="B2B Marketplace"
              className="w-full h-auto rounded-lg shadow-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;