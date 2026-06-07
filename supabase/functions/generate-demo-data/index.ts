import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Business categories with specific suppliers
    const categories = [
      {
        category: 'Beauty & Wellness',
        suppliers: [
          {
            name: 'Elegant Hair Studio',
            type: 'Salon',
            description: 'Premier hair salon offering cuts, color, and styling for all hair types. Specialists in African hair care and natural treatments.',
            city: 'Sandton',
            province: 'Gauteng',
            products: [
              { name: 'Ladies Haircut & Style', price: 350, unit: 'per service', category: 'Hair Services' },
              { name: 'Gents Cut', price: 150, unit: 'per service', category: 'Hair Services' },
              { name: 'Full Color Treatment', price: 1200, unit: 'per service', category: 'Hair Services' },
              { name: 'Brazilian Blowout', price: 1800, unit: 'per service', category: 'Hair Services' },
              { name: 'Natural Hair Treatments', price: 450, unit: 'per service', category: 'Hair Services' }
            ],
            isPremium: true
          },
          {
            name: 'Luxury Nails & Beauty',
            type: 'Beauty Salon',
            description: 'Exclusive nail and beauty bar specializing in manicures, pedicures, and beauty treatments using premium products.',
            city: 'Cape Town',
            province: 'Western Cape',
            products: [
              { name: 'Luxury Manicure', price: 250, unit: 'per service', category: 'Nail Services' },
              { name: 'Spa Pedicure', price: 350, unit: 'per service', category: 'Nail Services' },
              { name: 'Gel Nails - Full Set', price: 450, unit: 'per service', category: 'Nail Services' },
              { name: 'Facial Treatment', price: 550, unit: 'per service', category: 'Beauty Services' },
              { name: 'Waxing Services', price: 200, unit: 'per service', category: 'Beauty Services' }
            ],
            isPremium: true
          },
          {
            name: 'Tranquil Day Spa',
            type: 'Spa',
            description: 'Full-service day spa offering massage, facials, and wellness packages in a peaceful setting.',
            city: 'Durban',
            province: 'KwaZulu-Natal',
            products: [
              { name: 'Swedish Massage - 60min', price: 550, unit: 'per service', category: 'Massage Therapy' },
              { name: 'Deep Tissue Massage', price: 650, unit: 'per service', category: 'Massage Therapy' },
              { name: 'Couples Spa Package', price: 1800, unit: 'per package', category: 'Spa Packages' },
              { name: 'Hot Stone Therapy', price: 750, unit: 'per service', category: 'Massage Therapy' },
              { name: 'Full Day Wellness Package', price: 2500, unit: 'per package', category: 'Spa Packages' }
            ],
            isPremium: false
          }
        ]
      },
      {
        category: 'Food & Hospitality',
        suppliers: [
          {
            name: 'Township Kitchen',
            type: 'Restaurant',
            description: 'Authentic South African cuisine celebrating township flavors. Catering available for events.',
            city: 'Soweto',
            province: 'Gauteng',
            products: [
              { name: 'Event Catering - 50 People', price: 8500, unit: 'per event', category: 'Catering Services' },
              { name: 'Braai Platter Catering', price: 12000, unit: 'per event', category: 'Catering Services' },
              { name: 'Traditional Meal Package', price: 150, unit: 'per person', category: 'Restaurant' },
              { name: 'Corporate Lunch Catering', price: 6000, unit: 'per event', category: 'Catering Services' }
            ],
            isPremium: true
          },
          {
            name: 'Gourmet Events SA',
            type: 'Catering',
            description: 'High-end catering company specializing in weddings, corporate events, and private functions.',
            city: 'Johannesburg',
            province: 'Gauteng',
            products: [
              { name: 'Wedding Catering - 100 Guests', price: 35000, unit: 'per event', category: 'Catering Services' },
              { name: 'Corporate Event Package', price: 18000, unit: 'per event', category: 'Catering Services' },
              { name: 'Canape Selection', price: 250, unit: 'per person', category: 'Catering Services' },
              { name: 'Three Course Sit Down', price: 450, unit: 'per person', category: 'Catering Services' }
            ],
            isPremium: true
          },
          {
            name: 'Braai Masters',
            type: 'BBQ Catering',
            description: 'Traditional South African braai catering for all occasions. Mobile braai services available.',
            city: 'Pretoria',
            province: 'Gauteng',
            products: [
              { name: 'Braai Catering - 30 People', price: 5500, unit: 'per event', category: 'Catering Services' },
              { name: 'Premium Meat Selection', price: 250, unit: 'per kg', category: 'Food Products' },
              { name: 'Boerewors & Sides', price: 150, unit: 'per person', category: 'Catering Services' }
            ],
            isPremium: false
          }
        ]
      },
      {
        category: 'Construction & Hardware',
        suppliers: [
          {
            name: 'Build-It Supplies',
            type: 'Hardware Store',
            description: 'Complete building materials supplier. Bulk orders welcome. Delivery available across Gauteng.',
            city: 'Johannesburg',
            province: 'Gauteng',
            products: [
              { name: 'Cement - 50kg Bags', price: 85, unit: 'per bag', category: 'Building Materials' },
              { name: 'Bricks - Standard Clay', price: 2.50, unit: 'per brick', category: 'Building Materials' },
              { name: 'Roof Tiles - Concrete', price: 15, unit: 'per tile', category: 'Building Materials' },
              { name: 'Paint - Interior 20L', price: 650, unit: 'per tin', category: 'Paint & Supplies' },
              { name: 'Timber - Pine Planks', price: 120, unit: 'per meter', category: 'Building Materials' }
            ],
            isPremium: true
          },
          {
            name: 'Pro Contractors Ltd',
            type: 'Construction Company',
            description: 'Licensed construction contractors for residential and commercial projects. Quality workmanship guaranteed.',
            city: 'Cape Town',
            province: 'Western Cape',
            products: [
              { name: 'Home Renovations', price: 85000, unit: 'per project', category: 'Construction Services' },
              { name: 'Roofing Services', price: 25000, unit: 'per project', category: 'Construction Services' },
              { name: 'Painting - Exterior', price: 15000, unit: 'per project', category: 'Construction Services' },
              { name: 'Plumbing Installation', price: 8500, unit: 'per project', category: 'Construction Services' }
            ],
            isPremium: false
          }
        ]
      },
      {
        category: 'Electronics & Technology',
        suppliers: [
          {
            name: 'Tech Hub SA',
            type: 'Electronics Retailer',
            description: 'Latest laptops, phones, and accessories. Authorized dealer for major brands. Warranty and support included.',
            city: 'Sandton',
            province: 'Gauteng',
            products: [
              { name: 'Laptop - Business Model', price: 12500, unit: 'per unit', category: 'Computers' },
              { name: 'Smartphone - Mid Range', price: 5500, unit: 'per unit', category: 'Mobile Phones' },
              { name: 'Wireless Headphones', price: 850, unit: 'per unit', category: 'Accessories' },
              { name: 'USB-C Hub', price: 450, unit: 'per unit', category: 'Accessories' },
              { name: 'Laptop Bag', price: 350, unit: 'per unit', category: 'Accessories' }
            ],
            isPremium: true
          },
          {
            name: 'Smart Solutions',
            type: 'IT Services',
            description: 'IT support and network solutions for businesses. Hardware supply, installation, and maintenance.',
            city: 'Johannesburg',
            province: 'Gauteng',
            products: [
              { name: 'Network Setup - Small Office', price: 8500, unit: 'per project', category: 'IT Services' },
              { name: 'PC Repair & Maintenance', price: 550, unit: 'per hour', category: 'IT Services' },
              { name: 'Data Recovery Service', price: 2500, unit: 'per service', category: 'IT Services' },
              { name: 'Security Camera System', price: 15000, unit: 'per installation', category: 'Security' }
            ],
            isPremium: true
          }
        ]
      },
      {
        category: 'Fashion & Textiles',
        suppliers: [
          {
            name: 'African Prints Boutique',
            type: 'Fashion Retailer',
            description: 'Beautiful African print fabrics and custom clothing. Traditional and contemporary designs available.',
            city: 'Durban',
            province: 'KwaZulu-Natal',
            products: [
              { name: 'African Print Fabric', price: 180, unit: 'per meter', category: 'Fabrics' },
              { name: 'Custom Dress - Traditional', price: 1200, unit: 'per item', category: 'Clothing' },
              { name: 'Mens Shirt - African Print', price: 550, unit: 'per item', category: 'Clothing' },
              { name: 'Accessories Set', price: 350, unit: 'per set', category: 'Accessories' }
            ],
            isPremium: false
          }
        ]
      },
      {
        category: 'Automotive',
        suppliers: [
          {
            name: 'AutoParts Direct',
            type: 'Auto Parts',
            description: 'Quality auto parts and accessories for all vehicle makes. Trade and retail welcome.',
            city: 'Pretoria',
            province: 'Gauteng',
            products: [
              { name: 'Brake Pads - Standard', price: 450, unit: 'per set', category: 'Auto Parts' },
              { name: 'Oil Filter', price: 85, unit: 'per unit', category: 'Auto Parts' },
              { name: 'Battery - 12V', price: 1200, unit: 'per unit', category: 'Auto Parts' },
              { name: 'Wipers - Pair', price: 180, unit: 'per pair', category: 'Auto Parts' }
            ],
            isPremium: false
          },
          {
            name: 'Car Care Center',
            type: 'Auto Service',
            description: 'Full car servicing, repairs, and detailing. Qualified mechanics. All vehicle types.',
            city: 'Cape Town',
            province: 'Western Cape',
            products: [
              { name: 'Full Service', price: 1500, unit: 'per service', category: 'Auto Services' },
              { name: 'Major Service', price: 2800, unit: 'per service', category: 'Auto Services' },
              { name: 'Car Wash & Valet', price: 350, unit: 'per service', category: 'Auto Services' },
              { name: 'Wheel Alignment', price: 550, unit: 'per service', category: 'Auto Services' }
            ],
            isPremium: true
          }
        ]
      }
    ];

    // Sample reviews for different service types
    const reviewTemplates = [
      { rating: 5, comment: 'Absolutely excellent service! Very professional and the quality exceeded my expectations. Highly recommend!' },
      { rating: 5, comment: 'Best in the business. Will definitely be coming back and recommending to friends.' },
      { rating: 4, comment: 'Very good experience overall. Professional staff and quality work. Minor delays but worth the wait.' },
      { rating: 5, comment: 'Outstanding! Attention to detail is impressive. Great value for money.' },
      { rating: 4, comment: 'Solid service, good communication throughout. Would use again.' },
      { rating: 5, comment: 'Exceeded all expectations! The team was friendly, efficient, and the results are perfect.' },
      { rating: 4, comment: 'Very satisfied with the service. Professional approach and good pricing.' },
      { rating: 5, comment: 'Cannot fault them at all. Professional, friendly, and delivered exactly what was promised.' }
    ];

    const customerNames = [
      'Thabo Molefe', 'Sarah van der Merwe', 'Linda Nkosi', 'Michael Johnson',
      'Zanele Dlamini', 'Pieter Botha', 'Nomsa Khumalo', 'David Chen',
      'Lerato Mthembu', 'Johan Venter', 'Precious Mahlangu', 'Ryan Smith',
      'Thandiwe Ndlovu', 'Andre Pretorius', 'Busisiwe Zulu', 'James Brown'
    ];

    let stats = {
      suppliersCreated: 0,
      productsCreated: 0,
      reviewsCreated: 0,
      promotionsCreated: 0,
      subscriptionsCreated: 0
    };

    // Get subscription plans
    const { data: plans } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true);

    const monthlyPlan = plans?.find(p => p.name === 'Premium Monthly');
    const annualPlan = plans?.find(p => p.name === 'Premium Annual');

    // Process each category
    for (const cat of categories) {
      for (const supplierData of cat.suppliers) {
        // Create a test user for this supplier
        const testEmail = `${supplierData.name.toLowerCase().replace(/\s+/g, '.')}@demo.co.za`;
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: testEmail,
          password: 'Demo123!',
          email_confirm: true
        });

        if (authError) {
          console.error('Auth error:', authError);
          continue;
        }

        const userId = authData.user.id;

        // Get coordinates for the city
        const cityCoords: Record<string, { lat: number, lng: number }> = {
          'Sandton': { lat: -26.1076, lng: 28.0567 },
          'Cape Town': { lat: -33.9249, lng: 18.4241 },
          'Durban': { lat: -29.8587, lng: 31.0218 },
          'Soweto': { lat: -26.2678, lng: 27.8585 },
          'Johannesburg': { lat: -26.2041, lng: 28.0473 },
          'Pretoria': { lat: -25.7479, lng: 28.2293 }
        };

        const coords = cityCoords[supplierData.city] || { lat: -26.2041, lng: 28.0473 };

        // Create supplier profile
        const { data: supplier, error: supplierError } = await supabase
          .from('supplier_profiles')
          .insert({
            user_id: userId,
            company_name: supplierData.name,
            company_type: supplierData.type,
            company_description: supplierData.description,
            street_address: `${Math.floor(Math.random() * 500) + 1} Main Street`,
            city: supplierData.city,
            state_province: supplierData.province,
            postal_code: String(Math.floor(Math.random() * 9000) + 1000),
            country: 'South Africa',
            latitude: coords.lat,
            longitude: coords.lng,
            company_phone: `+27 ${Math.floor(Math.random() * 90) + 10} ${Math.floor(Math.random() * 900) + 100} ${Math.floor(Math.random() * 9000) + 1000}`,
            company_email: testEmail,
            whatsapp_number: `+27${Math.floor(Math.random() * 900000000) + 100000000}`,
            website_url: `https://www.${supplierData.name.toLowerCase().replace(/\s+/g, '')}.co.za`,
            product_categories: [cat.category],
            verification_status: 'verified',
            is_verified: true,
            is_premium: supplierData.isPremium,
            profile_views: Math.floor(Math.random() * 500) + 50,
            profile_clicks: Math.floor(Math.random() * 100) + 10,
            quote_requests: Math.floor(Math.random() * 30) + 5,
            overall_rating: 4.5 + Math.random() * 0.5,
            accepted_payment_methods: ['Cash', 'EFT', 'Credit Card'],
            delivery_options: ['Collection', 'Delivery'],
            service_radius_km: 50,
            operating_hours: {
              monday: '08:00-17:00',
              tuesday: '08:00-17:00',
              wednesday: '08:00-17:00',
              thursday: '08:00-17:00',
              friday: '08:00-17:00',
              saturday: '08:00-13:00',
              sunday: 'Closed'
            }
          })
          .select()
          .single();

        if (supplierError) {
          console.error('Supplier error:', supplierError);
          continue;
        }

        stats.suppliersCreated++;

        // Create products
        for (const product of supplierData.products) {
          const { error: productError } = await supabase
            .from('supplier_products')
            .insert({
              supplier_id: supplier.id,
              name: product.name,
              description: `Quality ${product.name.toLowerCase()} service/product`,
              price: product.price,
              price_unit: product.unit,
              category: product.category,
              is_available: true,
              minimum_order_quantity: 1
            });

          if (!productError) stats.productsCreated++;
        }

        // Create reviews (3-8 per supplier)
        const numReviews = Math.floor(Math.random() * 6) + 3;
        for (let i = 0; i < numReviews; i++) {
          const review = reviewTemplates[Math.floor(Math.random() * reviewTemplates.length)];
          const reviewerName = customerNames[Math.floor(Math.random() * customerNames.length)];
          
          const { error: reviewError } = await supabase
            .from('supplier_reviews')
            .insert({
              supplier_id: supplier.id,
              reviewer_name: reviewerName,
              reviewer_email: `${reviewerName.toLowerCase().replace(/\s+/g, '.')}@email.com`,
              rating: review.rating,
              comment: review.comment,
              is_verified: true,
              supplier_response: supplierData.isPremium && Math.random() > 0.5 
                ? 'Thank you for your kind words! We appreciate your business and look forward to serving you again.'
                : null,
              responded_at: supplierData.isPremium && Math.random() > 0.5 ? new Date().toISOString() : null
            });

          if (!reviewError) stats.reviewsCreated++;
        }

        // Create subscription for premium suppliers
        if (supplierData.isPremium && (monthlyPlan || annualPlan)) {
          const plan = Math.random() > 0.5 ? monthlyPlan : annualPlan;
          if (plan) {
            const startDate = new Date();
            const endDate = new Date();
            endDate.setMonth(endDate.getMonth() + (plan.name.includes('Annual') ? 12 : 1));

            const { error: subError } = await supabase
              .from('user_subscriptions')
              .insert({
                user_id: userId,
                supplier_id: supplier.id,
                plan_id: plan.id,
                billing_cycle: plan.name.includes('Annual') ? 'annual' : 'monthly',
                start_date: startDate.toISOString(),
                end_date: endDate.toISOString(),
                status: 'active',
                auto_renew: true
              });

            if (!subError) stats.subscriptionsCreated++;
          }
        }

        // Create promotion for some premium suppliers
        if (supplierData.isPremium && Math.random() > 0.4) {
          const startDate = new Date();
          const endDate = new Date();
          endDate.setDate(endDate.getDate() + 30);

          const { error: promoError } = await supabase
            .from('promotions')
            .insert({
              supplier_id: supplier.id,
              promotion_type: Math.random() > 0.5 ? 'featured_listing' : 'banner_ad',
              price_paid: Math.random() > 0.5 ? 500 : 1000,
              start_date: startDate.toISOString(),
              end_date: endDate.toISOString(),
              is_active: true,
              impressions: Math.floor(Math.random() * 1000) + 100,
              clicks: Math.floor(Math.random() * 50) + 10
            });

          if (!promoError) stats.promotionsCreated++;
        }
      }
    }

    console.log('Demo data generation complete:', stats);

    return new Response(
      JSON.stringify({ 
        success: true,
        stats
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error: any) {
    console.error('Error generating demo data:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});
