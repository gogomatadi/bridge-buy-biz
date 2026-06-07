import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Complete South African location data: Province -> City -> Suburbs
const southAfricanLocations = [
  { 
    province: 'Western Cape', 
    cities: [
      { name: 'Cape Town', suburbs: ['Sea Point', 'Green Point', 'Camps Bay', 'Claremont', 'Rondebosch', 'Constantia', 'Woodstock', 'Observatory', 'Muizenberg', 'Fish Hoek', 'Tokai', 'Bellville', 'Durbanville', 'Milnerton', 'Bloubergstrand'] },
      { name: 'Stellenbosch', suburbs: ['Die Boord', 'Paradyskloof', 'Welgevonden', 'Dalsig', 'Onderpapegaaiberg'] },
      { name: 'George', suburbs: ['Heather Park', 'Denneoord', 'Fernridge', 'Bergsig', 'Loerie Park'] },
      { name: 'Worcester', suburbs: ['Avian Park', 'Roodewal', 'Riverview', 'Mountain View'] },
      { name: 'Paarl', suburbs: ['Courtrai', 'Lemoenkloof', 'Klein Parys', 'Southern Paarl'] },
      { name: 'Mossel Bay', suburbs: ['Dana Bay', 'Great Brak River', 'Hartenbos', 'Pinnacle Point'] },
      { name: 'Hermanus', suburbs: ['Voëlklip', 'Onrus', 'Vermont', 'Sandbaai', 'Hawston'] },
      { name: 'Somerset West', suburbs: ['Helderberg', 'Strand', 'Gordons Bay', 'Erinvale'] }
    ]
  },
  { 
    province: 'Gauteng', 
    cities: [
      { name: 'Johannesburg', suburbs: ['Sandton', 'Rosebank', 'Bryanston', 'Morningside', 'Fourways', 'Melrose', 'Parktown', 'Houghton', 'Norwood', 'Melville', 'Greenside', 'Parkhurst', 'Randburg', 'Roodepoort', 'Florida'] },
      { name: 'Pretoria', suburbs: ['Brooklyn', 'Waterkloof', 'Menlo Park', 'Hatfield', 'Arcadia', 'Lynnwood', 'Faerie Glen', 'Garsfontein', 'Montana', 'Wonderboom'] },
      { name: 'Boksburg', suburbs: ['Bardene', 'Sunward Park', 'Rynfield', 'Witfield'] },
      { name: 'Germiston', suburbs: ['Primrose', 'Lambton', 'Bedfordview'] },
      { name: 'Sandton', suburbs: ['Rivonia', 'Sunninghill', 'Woodmead', 'Bryanston', 'Sandhurst'] },
      { name: 'Centurion', suburbs: ['Eldoraigne', 'Lyttelton', 'Irene', 'Wierdapark', 'Hennopspark'] },
      { name: 'Midrand', suburbs: ['Halfway House', 'Carlswald', 'Kyalami', 'Blue Hills', 'Noordwyk'] }
    ]
  },
  { 
    province: 'KwaZulu-Natal', 
    cities: [
      { name: 'Durban', suburbs: ['Umhlanga', 'Ballito', 'La Lucia', 'Morningside', 'Berea', 'Musgrave', 'Glenwood', 'Westville', 'Hillcrest', 'Pinetown', 'Kloof', 'Amanzimtoti', 'Umdloti'] },
      { name: 'Pietermaritzburg', suburbs: ['Hayfields', 'Scottsville', 'Wembley', 'Prestbury', 'Clarendon'] },
      { name: 'Richards Bay', suburbs: ['Meerensee', 'Arboretum', 'Birdswood', 'Veld en Vlei'] },
      { name: 'Newcastle', suburbs: ['Lennoxton', 'Madadeni', 'Amajuba'] },
      { name: 'Ladysmith', suburbs: ['Farview', 'Colenso', 'Steadville'] },
      { name: 'Umhlanga', suburbs: ['Umhlanga Rocks', 'La Lucia Ridge', 'Gateway', 'Mount Edgecombe'] },
      { name: 'Ballito', suburbs: ['Zimbali', 'Sheffield Beach', 'Salt Rock', 'Shaka\'s Rock'] }
    ]
  },
  { 
    province: 'Eastern Cape', 
    cities: [
      { name: 'Port Elizabeth', suburbs: ['Summerstrand', 'Walmer', 'Mill Park', 'Newton Park', 'Humewood', 'Central', 'Lorraine', 'Fairview'] },
      { name: 'East London', suburbs: ['Beacon Bay', 'Gonubie', 'Nahoon', 'Vincent', 'Stirling'] },
      { name: 'Grahamstown', suburbs: ['Highlands', 'Oatlands', 'Market Square', 'Sunnyside'] },
      { name: 'Uitenhage', suburbs: ['Jubilee Park', 'Despatch', 'KwaNobuhle'] },
      { name: 'Queenstown', suburbs: ['Komani', 'Westbourne', 'Queens Industrial'] },
      { name: 'Mthatha', suburbs: ['Norwood', 'Northcrest', 'Southernwood'] }
    ]
  },
  { 
    province: 'Free State', 
    cities: [
      { name: 'Bloemfontein', suburbs: ['Westdene', 'Brandwag', 'Universitas', 'Langenhovenpark', 'Bayswater', 'Fichardt Park'] },
      { name: 'Welkom', suburbs: ['Bedelia', 'Doorn', 'Reitzpark', 'Flamingo'] },
      { name: 'Kroonstad', suburbs: ['Maokeng', 'Suidrand', 'Brentpark'] },
      { name: 'Bethlehem', suburbs: ['Bakenpark', 'Park West', 'Dihlabeng'] },
      { name: 'Sasolburg', suburbs: ['Vaalpark', 'Zamdela', 'Coalbrook'] },
      { name: 'Parys', suburbs: ['Tuinplaas', 'Golf Estate', 'Schoemansville'] }
    ]
  },
  { 
    province: 'Limpopo', 
    cities: [
      { name: 'Polokwane', suburbs: ['Bendor', 'Flora Park', 'Ivy Park', 'Welgelegen', 'Superbia'] },
      { name: 'Thohoyandou', suburbs: ['Shayandima', 'Makwarela', 'Tshilamba'] },
      { name: 'Tzaneen', suburbs: ['Aquapark', 'Arbor Park', 'Pushkin'] },
      { name: 'Mokopane', suburbs: ['Sekgakgapeng', 'Mahwelereng', 'Mookgophong'] },
      { name: 'Musina', suburbs: ['Nancefield', 'Campbell', 'Harper'] },
      { name: 'Louis Trichardt', suburbs: ['Tshikota', 'Elim', 'Levubu'] },
      { name: 'Phalaborwa', suburbs: ['Lulekani', 'Namakgale', 'Extension 4'] }
    ]
  },
  { 
    province: 'Mpumalanga', 
    cities: [
      { name: 'Nelspruit', suburbs: ['Sonheuwel', 'West Acres', 'Steiltes', 'Riverside', 'White River'] },
      { name: 'Witbank', suburbs: ['Ext 5', 'Die Heuwel', 'Model Park', 'Tasbet Park'] },
      { name: 'Middelburg', suburbs: ['Kanonkop', 'Rockdale', 'Aerorand', 'Dennesig'] },
      { name: 'Secunda', suburbs: ['Ext 23', 'Ext 10', 'Trichardt'] },
      { name: 'Ermelo', suburbs: ['Cassim Park', 'Extension 6', 'Wesselton'] },
      { name: 'White River', suburbs: ['Rocky Drift', 'Plaston', 'Casterbridge'] }
    ]
  },
  { 
    province: 'North West', 
    cities: [
      { name: 'Mahikeng', suburbs: ['Unit 2', 'Golf View', 'Imperial Reserve'] },
      { name: 'Rustenburg', suburbs: ['Safari Gardens', 'Protea Park', 'Cashan', 'Waterfall East'] },
      { name: 'Klerksdorp', suburbs: ['Flamwood', 'Wilkoppies', 'Freemanville', 'Neserhof'] },
      { name: 'Potchefstroom', suburbs: ['Baillie Park', 'Miederpark', 'Van der Hoff Park', 'Grimbeeck Park'] },
      { name: 'Brits', suburbs: ['Elandsrand', 'Brits Central', 'Klipkruisfontein'] },
      { name: 'Hartbeespoort', suburbs: ['Kosmos', 'Melodie', 'Schoemansville', 'Ifafi'] }
    ]
  },
  { 
    province: 'Northern Cape', 
    cities: [
      { name: 'Kimberley', suburbs: ['Royldene', 'Monument Heights', 'Beaconsfield', 'Hadison Park'] },
      { name: 'Upington', suburbs: ['Middelpos', 'Progress', 'Louisvale'] },
      { name: 'Springbok', suburbs: ['Bergsig', 'Carolusberg', 'Nababeep'] },
      { name: 'Kuruman', suburbs: ['Wrenchville', 'Mothibistad', 'Bankara'] },
      { name: 'Kathu', suburbs: ['Mapoteng', 'Sesheng', 'Sishen'] }
    ]
  }
];

const serviceCategories = [
  'Plumbing', 'Electrical', 'HVAC', 'Home Maintenance', 'Repairs', 'Installation',
  'Cleaning & Sanitation', 'Professional Services', 'Technical Support', 'Emergency Services',
  'Massage Therapist', 'Carpentry', 'Painting', 'Landscaping', 'Security Services',
  'IT Support', 'Photography', 'Catering', 'Event Planning', 'Auto Repair', 'Roofing'
];

const companyPrefixes = [
  'Pro', 'Elite', 'Quality', 'Premier', 'Expert', 'Reliable', 'Professional',
  'Ace', 'Top', 'Master', 'Swift', 'Rapid', 'Local', 'City', 'Metro', 'Ubuntu', 'Mzansi'
];

const companySuffixes = [
  'Services', 'Solutions', 'Experts', 'Professionals', 'Specialists',
  'Pro', 'Works', 'Care', 'Tech', 'Group', 'Team', 'Plus', 'SA'
];

// Comprehensive coordinates for all cities
const cityCoordinates: { [key: string]: { lat: number; lng: number } } = {
  'Cape Town': { lat: -33.9249, lng: 18.4241 },
  'Stellenbosch': { lat: -33.9321, lng: 18.8602 },
  'George': { lat: -33.9628, lng: 22.4619 },
  'Worcester': { lat: -33.6461, lng: 19.4508 },
  'Paarl': { lat: -33.7378, lng: 18.9645 },
  'Mossel Bay': { lat: -34.1833, lng: 22.1333 },
  'Hermanus': { lat: -34.4121, lng: 19.2463 },
  'Somerset West': { lat: -34.0833, lng: 18.8500 },
  'Johannesburg': { lat: -26.2041, lng: 28.0473 },
  'Pretoria': { lat: -25.7479, lng: 28.2293 },
  'Boksburg': { lat: -26.2143, lng: 28.2608 },
  'Germiston': { lat: -26.2309, lng: 28.1775 },
  'Sandton': { lat: -26.1076, lng: 28.0567 },
  'Centurion': { lat: -25.8603, lng: 28.1894 },
  'Midrand': { lat: -25.9891, lng: 28.1276 },
  'Durban': { lat: -29.8587, lng: 31.0218 },
  'Pietermaritzburg': { lat: -29.6017, lng: 30.3794 },
  'Richards Bay': { lat: -28.7831, lng: 32.0378 },
  'Newcastle': { lat: -27.7574, lng: 29.9317 },
  'Ladysmith': { lat: -28.5570, lng: 29.7816 },
  'Umhlanga': { lat: -29.7333, lng: 31.0833 },
  'Ballito': { lat: -29.5389, lng: 31.2142 },
  'Port Elizabeth': { lat: -33.9580, lng: 25.6191 },
  'East London': { lat: -33.0153, lng: 27.9116 },
  'Grahamstown': { lat: -33.3117, lng: 26.5244 },
  'Uitenhage': { lat: -33.7667, lng: 25.4000 },
  'Queenstown': { lat: -31.8978, lng: 26.8761 },
  'Mthatha': { lat: -31.5889, lng: 28.7844 },
  'Bloemfontein': { lat: -29.0852, lng: 26.1596 },
  'Welkom': { lat: -27.9838, lng: 26.7353 },
  'Kroonstad': { lat: -27.6506, lng: 27.2317 },
  'Bethlehem': { lat: -28.2258, lng: 28.3036 },
  'Sasolburg': { lat: -26.8136, lng: 27.8286 },
  'Parys': { lat: -26.9039, lng: 27.4581 },
  'Polokwane': { lat: -23.9045, lng: 29.4689 },
  'Thohoyandou': { lat: -22.9500, lng: 30.4833 },
  'Tzaneen': { lat: -23.8300, lng: 30.1667 },
  'Mokopane': { lat: -24.1833, lng: 29.0167 },
  'Musina': { lat: -22.3333, lng: 30.0500 },
  'Louis Trichardt': { lat: -23.0436, lng: 29.9003 },
  'Phalaborwa': { lat: -23.9333, lng: 31.1333 },
  'Nelspruit': { lat: -25.4653, lng: 30.9700 },
  'Witbank': { lat: -25.8700, lng: 29.2167 },
  'Middelburg': { lat: -25.7753, lng: 29.4614 },
  'Secunda': { lat: -26.5167, lng: 29.1667 },
  'Ermelo': { lat: -26.5333, lng: 29.9833 },
  'White River': { lat: -25.3333, lng: 31.0167 },
  'Mahikeng': { lat: -25.8601, lng: 25.6403 },
  'Rustenburg': { lat: -25.6667, lng: 27.2500 },
  'Klerksdorp': { lat: -26.8667, lng: 26.6500 },
  'Potchefstroom': { lat: -26.7167, lng: 27.1000 },
  'Brits': { lat: -25.6347, lng: 27.7806 },
  'Hartbeespoort': { lat: -25.7500, lng: 27.8833 },
  'Kimberley': { lat: -28.7282, lng: 24.7499 },
  'Upington': { lat: -28.4625, lng: 21.2567 },
  'Springbok': { lat: -29.6667, lng: 17.8833 },
  'Kuruman': { lat: -27.4500, lng: 23.4333 },
  'Kathu': { lat: -27.6906, lng: 23.0442 }
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { count = 50 } = await req.json();
    
    console.log(`Generating ${count} service providers distributed across all provinces with full location data`);

    const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    const randFloat = (min: number, max: number) => Math.round((Math.random() * (max - min) + min) * 10) / 10;
    const pick = <T,>(arr: T[]): T => arr[rand(0, arr.length - 1)];
    const pickMany = <T,>(arr: T[], n: number): T[] => Array.from(new Set(Array.from({ length: n }, () => pick(arr))));

    const providers: any[] = [];

    for (let i = 0; i < count; i++) {
      // Distribute evenly across all provinces
      const locationData = southAfricanLocations[i % southAfricanLocations.length];
      const cityData = pick(locationData.cities);
      const suburb = pick(cityData.suburbs);
      const coordinates = cityCoordinates[cityData.name] || { lat: -26.0, lng: 28.0 };
      
      // Add variation to coordinates (within ~5km radius)
      const latVariation = (Math.random() - 0.5) * 0.08;
      const lngVariation = (Math.random() - 0.5) * 0.08;

      const mainCategory = pick(serviceCategories);
      const categories = [mainCategory, ...pickMany(serviceCategories.filter(c => c !== mainCategory), rand(1, 2))];

      // Build service areas including suburb, city, and nearby areas
      const serviceAreas = [
        suburb,
        cityData.name,
        ...pickMany(cityData.suburbs.filter(s => s !== suburb), rand(1, 3)),
        ...pickMany(locationData.cities.filter(c => c.name !== cityData.name).map(c => c.name), rand(0, 2))
      ];

      providers.push({
        company_name: `${pick(companyPrefixes)} ${mainCategory} ${pick(companySuffixes)}`,
        company_type: pick(['Sole Proprietor', 'Partnership', 'Private Company', 'Contractor']),
        company_description: `Professional ${mainCategory.toLowerCase()} services in ${suburb}, ${cityData.name}. Serving ${locationData.province} with quality workmanship and customer satisfaction.`,
        street_address: `${rand(1, 999)} ${pick(['Main Rd', 'Church St', 'High St', 'Market St', 'Victoria St', 'Nelson Mandela Dr', 'Voortrekker Rd'])}, ${suburb}`,
        city: cityData.name,
        state_province: locationData.province,
        postal_code: String(rand(1000, 9999)),
        country: 'South Africa',
        latitude: coordinates.lat + latVariation,
        longitude: coordinates.lng + lngVariation,
        company_phone: `+27 ${rand(10, 79)} ${rand(100, 999)} ${rand(1000, 9999)}`,
        company_email: `info${i}@${mainCategory.toLowerCase().replace(/\s+/g, '')}.co.za`,
        website_url: rand(0, 100) > 60 ? `www.${mainCategory.toLowerCase().replace(/\s+/g, '')}-${cityData.name.toLowerCase().replace(/\s+/g, '')}.co.za` : null,
        business_registration_number: rand(0, 100) > 50 ? `${rand(1000, 9999)}/${rand(100000, 999999)}/07` : null,
        service_categories: categories,
        service_areas: serviceAreas,
        hourly_rate: randFloat(150, 800),
        minimum_service_fee: randFloat(300, 1500),
        response_time_hours: rand(2, 48),
        service_radius_km: rand(20, 100),
        certifications: rand(0, 100) > 50 ? pickMany([
          'Trade Certificate', 'Safety Certification', 'Professional License',
          'Industry Accreditation', 'Insurance Coverage'
        ], rand(1, 3)) : [],
        accepted_payment_methods: pickMany(['Cash', 'EFT', 'Credit Card', 'Debit Card', 'SnapScan', 'Zapper'], rand(3, 5)),
        established_year: rand(2005, 2023),
        number_of_employees: rand(1, 25),
        annual_turnover_range: pick(['R100k-R500k', 'R500k-R1M', 'R1M-R5M', 'R5M+']),
        overall_rating: randFloat(3.5, 5.0),
        total_jobs: rand(10, 500),
        is_verified: true,
        is_premium: rand(0, 100) > 80,
        verification_status: 'verified',
        profile_views: rand(50, 1000),
        profile_clicks: rand(10, 200),
        quote_requests: rand(5, 100),
        whatsapp_number: rand(0, 100) > 40 ? `+27 ${rand(60, 89)} ${rand(100, 999)} ${rand(1000, 9999)}` : null,
        operating_hours: {
          monday: '08:00 - 17:00',
          tuesday: '08:00 - 17:00',
          wednesday: '08:00 - 17:00',
          thursday: '08:00 - 17:00',
          friday: '08:00 - 17:00',
          saturday: '09:00 - 13:00',
          sunday: 'Closed'
        }
      });
    }

    console.log(`Prepared ${providers.length} providers across ${southAfricanLocations.length} provinces with suburb data`);

    // Create a unique test user for each provider
    const insertedProviders: any[] = [];
    
    for (const provider of providers) {
      // Create test user
      const { data: userData, error: userError } = await supabase.auth.admin.createUser({
        email: `test-provider-${Date.now()}-${rand(1000, 9999)}@example.com`,
        password: 'TestPassword123!',
        email_confirm: true,
      });

      if (userError || !userData.user) {
        console.error('Failed to create test user:', userError);
        continue;
      }

      // Insert provider with user_id
      const { data: insertedData, error: insertError } = await supabase
        .from('service_provider_profiles')
        .insert({ ...provider, user_id: userData.user.id })
        .select()
        .single();

      if (insertError) {
        console.error('Database insert error:', insertError);
        continue;
      }

      insertedProviders.push(insertedData);
    }

    // Count by province for summary
    const provinceCounts: Record<string, number> = {};
    insertedProviders.forEach(p => {
      provinceCounts[p.state_province] = (provinceCounts[p.state_province] || 0) + 1;
    });

    console.log(`Successfully inserted ${insertedProviders.length} providers`);
    console.log('Distribution:', provinceCounts);

    return new Response(JSON.stringify({
      success: true,
      generated: providers.length,
      inserted: insertedProviders.length,
      distribution: provinceCounts
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error('Error in generate-providers function:', error);
    return new Response(JSON.stringify({
      error: error.message || 'An error occurred',
      details: error
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
