import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, MapPin, Package, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const fallbackSuppliers = [
  {
    id: 1,
    name: 'TechSource Electronics',
    location: 'Johannesburg, GP',
    rating: 4.8,
    reviewCount: 245,
    categories: ['Electronics', 'Components'],
    productsCount: 1250,
    verified: true,
    description: 'Leading supplier of electronic components and tech accessories for businesses.',
    image: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=300&h=200&fit=crop',
    type: 'product'
  },
  {
    id: 2,
    name: 'FitLife Personal Training',
    location: 'Cape Town, WC',
    rating: 4.9,
    reviewCount: 312,
    categories: ['Fitness', 'Wellness'],
    productsCount: 0,
    servicesCount: 85,
    verified: true,
    description: 'Certified personal trainers offering one-on-one and group fitness sessions.',
    image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=300&h=200&fit=crop',
    type: 'service'
  },
  {
    id: 3,
    name: 'Serenity Massage Therapy',
    location: 'Durban, KZN',
    rating: 4.9,
    reviewCount: 287,
    categories: ['Massage', 'Wellness'],
    productsCount: 0,
    servicesCount: 42,
    verified: true,
    description: 'Professional therapeutic massage services for relaxation and recovery.',
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=300&h=200&fit=crop',
    type: 'service'
  },
  {
    id: 4,
    name: 'ProClean Services',
    location: 'Pretoria, GP',
    rating: 4.8,
    reviewCount: 203,
    categories: ['Cleaning', 'Maintenance'],
    productsCount: 0,
    servicesCount: 520,
    verified: true,
    description: 'Professional cleaning and maintenance services for commercial spaces.',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&h=200&fit=crop',
    type: 'service'
  },
  {
    id: 5,
    name: 'MindWell Therapy',
    location: 'Sandton, GP',
    rating: 5.0,
    reviewCount: 156,
    categories: ['Psychology', 'Counseling'],
    productsCount: 0,
    servicesCount: 28,
    verified: true,
    description: 'Licensed therapists providing mental health support and counseling services.',
    image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&h=200&fit=crop',
    type: 'service'
  },
  {
    id: 6,
    name: 'EduPro Tutoring',
    location: 'Port Elizabeth, EC',
    rating: 4.7,
    reviewCount: 189,
    categories: ['Education', 'Tutoring'],
    productsCount: 0,
    servicesCount: 145,
    verified: true,
    description: 'Expert tutors for all subjects and grade levels, both online and in-person.',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=300&h=200&fit=crop',
    type: 'service'
  }
];

const FeaturedSuppliers = () => {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('supplier_profiles')
        .select('id, company_name, city, state_province, overall_rating, product_categories, company_description, total_orders')
        .eq('verification_status', 'approved')
        .order('overall_rating', { ascending: false })
        .limit(6);
      if (!error) setProviders(data || []);
    })();
  }, []);

  const handleViewSupplier = (id?: string) => {
    if (id) navigate(`/supplier/${id}`);
    else navigate('/suppliers');
  };

  const handleBrowseAll = () => {
    navigate('/suppliers');
  };
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-heading font-bold text-foreground mb-4">
            Featured Service on Demand
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Connect with top-rated suppliers and on-demand service professionals with proven track records
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(providers.length ? providers : fallbackSuppliers).map((supplier: any) => {
            const isDb = !!supplier.company_name;
            const id = isDb ? supplier.id : supplier.id;
            const name = isDb ? supplier.company_name : supplier.name;
            const location = isDb ? `${supplier.city}, ${supplier.state_province}` : supplier.location;
            const rating = isDb ? supplier.overall_rating : supplier.rating;
            const categories = isDb ? (supplier.product_categories || []) : supplier.categories;
            const description = isDb ? supplier.company_description : supplier.description;
            const productsCount = (supplier.productsCount || supplier.total_orders || 0);
            const image = supplier.image || '/placeholder.svg';
            return (
              <Card key={id} className="hover:shadow-lg transition-all duration-200 hover:scale-105 bg-supplier-card border-supplier-border">
                <CardHeader className="p-0">
                  <img
                    src={image}
                    alt={name}
                    className="w-full h-48 object-cover rounded-t-lg"
                  />
                </CardHeader>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-foreground text-lg line-clamp-1">
                      {name}
                    </h3>
                    <Badge variant="secondary" className="text-xs">
                      Verified
                    </Badge>
                  </div>

                  <div className="flex items-center text-sm text-muted-foreground mb-2">
                    <MapPin className="h-3 w-3 mr-1" />
                    {location}
                  </div>

                  <div className="flex items-center mb-3">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 fill-rating-star text-rating-star mr-1" />
                      <span className="font-medium text-sm">{Number(rating).toFixed(1)}</span>
                    </div>
                    {productsCount ? (
                      <span className="text-muted-foreground text-sm ml-2">
                        ({productsCount} orders)
                      </span>
                    ) : null}
                  </div>

                  {description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {description}
                    </p>
                  )}

                  {categories?.length > 0 && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                      <div className="flex gap-1 flex-wrap">
                        {categories.slice(0, 3).map((category: string, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {category}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button onClick={() => handleViewSupplier(isDb ? supplier.id : undefined)} className="w-full" variant="outline">
                    View Profile
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <Button onClick={handleBrowseAll} variant="hero" size="lg">
            Browse All Services
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedSuppliers;