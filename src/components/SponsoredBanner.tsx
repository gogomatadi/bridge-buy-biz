import React, { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, MapPin, Tag, Star, Building2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

interface Promotion {
  id: string;
  supplier_id: string;
  banner_image_url: string | null;
  banner_link_url: string | null;
  impressions: number;
  clicks: number;
  promotion_type: string;
  supplier_profiles: {
    company_name: string;
    company_description: string | null;
    company_type: string;
    city: string;
    state_province: string;
    product_categories: string[] | null;
    overall_rating: number | null;
    profile_images: any;
  };
}

const SponsoredBanner = () => {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [displayedPromotions, setDisplayedPromotions] = useState<Promotion[]>([]);
  const pageRef = useRef(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAllPromotions();
    
    // Rotate to next promotion every 60 seconds (1 minute)
    const rotationInterval = setInterval(() => {
      rotatePromotions();
    }, 60000);

    return () => clearInterval(rotationInterval);
  }, []);

  useEffect(() => {
    // Update displayed promotions when promotions or page changes
    if (promotions.length > 0) {
      const startIndex = pageRef.current * 20;
      const endIndex = Math.min(startIndex + 20, promotions.length);
      setDisplayedPromotions(promotions.slice(startIndex, endIndex));
      setCurrentIndex(0);
    }
  }, [promotions]);

  const fetchAllPromotions = async () => {
    try {
      const { data, error } = await supabase
        .from('promotions')
        .select(`
          id,
          supplier_id,
          banner_image_url,
          banner_link_url,
          impressions,
          clicks,
          promotion_type,
          supplier_profiles (
            company_name,
            company_description,
            company_type,
            city,
            state_province,
            product_categories,
            overall_rating,
            profile_images
          )
        `)
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching promotions:', error);
        return;
      }

      if (data && data.length > 0) {
        setPromotions(data);
        const initialDisplayed = data.slice(0, Math.min(20, data.length));
        setDisplayedPromotions(initialDisplayed);
        
        // Track impression for first promotion
        trackImpression(data[0]);
      }
    } catch (error) {
      console.error('Error fetching promotions:', error);
    }
  };

  const rotatePromotions = () => {
    if (displayedPromotions.length === 0) return;

    setCurrentIndex(prevIndex => {
      const nextIndex = (prevIndex + 1) % displayedPromotions.length;
      
      // If we've cycled through all displayed promotions, load next batch
      if (nextIndex === 0 && promotions.length > 20) {
        const totalPages = Math.ceil(promotions.length / 20);
        pageRef.current = (pageRef.current + 1) % totalPages;
        const startIndex = pageRef.current * 20;
        const endIndex = Math.min(startIndex + 20, promotions.length);
        setDisplayedPromotions(promotions.slice(startIndex, endIndex));
      }
      
      // Track impression for new promotion
      if (displayedPromotions[nextIndex]) {
        trackImpression(displayedPromotions[nextIndex]);
      }
      
      return nextIndex;
    });
    setIsVisible(true);
  };

  const trackImpression = async (promo: Promotion) => {
    await supabase
      .from('promotions')
      .update({ impressions: promo.impressions + 1 })
      .eq('id', promo.id);
  };

  const handleClick = async () => {
    const currentPromotion = displayedPromotions[currentIndex];
    if (!currentPromotion) return;

    // Track click
    await supabase
      .from('promotions')
      .update({ clicks: currentPromotion.clicks + 1 })
      .eq('id', currentPromotion.id);

    if (currentPromotion.banner_link_url) {
      window.open(currentPromotion.banner_link_url, '_blank');
    } else {
      navigate(`/supplier/${currentPromotion.supplier_id}`);
    }
  };

  const currentPromotion = displayedPromotions[currentIndex];

  if (!currentPromotion || !isVisible) return null;

  const { supplier_profiles: supplier } = currentPromotion;
  const categories = supplier.product_categories || [];
  const profileImage = Array.isArray(supplier.profile_images) && supplier.profile_images.length > 0 
    ? supplier.profile_images[0] 
    : currentPromotion.banner_image_url;

  return (
    <Card className="relative overflow-hidden border-2 border-primary/30 shadow-lg hover:shadow-xl transition-shadow duration-300">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-accent/5 to-primary/10" />
      
      {/* Close button */}
      <div className="absolute top-3 right-3 z-10">
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            setIsVisible(false);
          }}
          className="h-7 w-7 rounded-full bg-background/90 hover:bg-background shadow-sm"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div 
        className="relative p-5 flex flex-col md:flex-row gap-5 items-start cursor-pointer" 
        onClick={handleClick}
      >
        {/* Profile Image */}
        {profileImage && (
          <div className="w-full md:w-32 h-32 rounded-xl overflow-hidden flex-shrink-0 shadow-md border border-border/50">
            <img
              src={profileImage}
              alt={supplier.company_name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 space-y-3 min-w-0">
          {/* Badge and Rating Row */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold px-3 py-1">
              ✨ FEATURED SUPPLIER
            </Badge>
            {supplier.overall_rating && supplier.overall_rating > 0 && (
              <div className="flex items-center gap-1 text-sm text-amber-500">
                <Star className="h-4 w-4 fill-current" />
                <span className="font-medium">{supplier.overall_rating.toFixed(1)}</span>
              </div>
            )}
          </div>
          
          {/* Company Name and Type */}
          <div>
            <h3 className="text-xl font-bold text-foreground truncate">
              {supplier.company_name}
            </h3>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
              <Building2 className="h-3.5 w-3.5" />
              <span>{supplier.company_type}</span>
            </div>
          </div>

          {/* Categories - What they do */}
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="h-4 w-4 text-primary flex-shrink-0" />
              {categories.slice(0, 4).map((category, index) => (
                <Badge 
                  key={index} 
                  variant="secondary" 
                  className="text-xs bg-secondary/50 hover:bg-secondary/70"
                >
                  {category}
                </Badge>
              ))}
              {categories.length > 4 && (
                <span className="text-xs text-muted-foreground">+{categories.length - 4} more</span>
              )}
            </div>
          )}

          {/* Description */}
          {supplier.company_description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {supplier.company_description}
            </p>
          )}
          
          {/* Location */}
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
            <span>{supplier.city}, {supplier.state_province}</span>
          </div>
        </div>

        {/* CTA */}
        <div className="flex items-center gap-2 text-primary font-semibold hover:text-primary/80 transition-colors md:self-center">
          <span>View Profile</span>
          <ExternalLink className="h-4 w-4" />
        </div>
      </div>

      {/* Promotion counter indicator */}
      {displayedPromotions.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
          {displayedPromotions.slice(0, Math.min(10, displayedPromotions.length)).map((_, index) => (
            <div 
              key={index}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                index === currentIndex ? 'bg-primary' : 'bg-primary/30'
              }`}
            />
          ))}
          {displayedPromotions.length > 10 && (
            <span className="text-xs text-muted-foreground ml-1">...</span>
          )}
        </div>
      )}
    </Card>
  );
};

export default SponsoredBanner;
