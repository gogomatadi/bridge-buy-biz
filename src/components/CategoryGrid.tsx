import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { 
  Laptop, 
  Coffee, 
  Wrench, 
  FileText, 
  Truck,
  Hammer,
  Zap,
  UserCheck,
  Dumbbell,
  Sparkles,
  Stethoscope,
  Briefcase,
  Home,
  Camera,
  Music,
  BookOpen
} from 'lucide-react';

const categories = [
  {
    id: 1,
    name: 'Electronics & Tech',
    icon: Laptop,
    count: '2.5K+ Products',
    color: 'text-blue-600',
    type: 'product'
  },
  {
    id: 2,
    name: 'Food & Beverage',
    icon: Coffee,
    count: '1.8K+ Products',
    color: 'text-amber-600',
    type: 'product'
  },
  {
    id: 3,
    name: 'Office Supplies',
    icon: FileText,
    count: '1.2K+ Products',
    color: 'text-green-600',
    type: 'product'
  },
  {
    id: 4,
    name: 'Industrial Supplies',
    icon: Wrench,
    count: '3.2K+ Products',
    color: 'text-gray-600',
    type: 'product'
  },
  {
    id: 5,
    name: 'Delivery Services',
    icon: Truck,
    count: '450+ Services',
    color: 'text-indigo-600',
    type: 'service'
  },
  {
    id: 6,
    name: 'Maintenance & Repair',
    icon: Hammer,
    count: '680+ Services',
    color: 'text-red-600',
    type: 'service'
  },
  {
    id: 7,
    name: 'Cleaning Services',
    icon: UserCheck,
    count: '520+ Services',
    color: 'text-teal-600',
    type: 'service'
  },
  {
    id: 8,
    name: 'Electrical Services',
    icon: Zap,
    count: '390+ Services',
    color: 'text-yellow-600',
    type: 'service'
  },
  {
    id: 9,
    name: 'Massage Therapy',
    icon: Sparkles,
    count: '285+ Services',
    color: 'text-purple-600',
    type: 'service'
  },
  {
    id: 10,
    name: 'Personal Trainers',
    icon: Dumbbell,
    count: '420+ Services',
    color: 'text-orange-600',
    type: 'service'
  },
  {
    id: 11,
    name: 'Healthcare & Therapy',
    icon: Stethoscope,
    count: '350+ Services',
    color: 'text-rose-600',
    type: 'service'
  },
  {
    id: 12,
    name: 'Business Consulting',
    icon: Briefcase,
    count: '220+ Services',
    color: 'text-slate-600',
    type: 'service'
  },
  {
    id: 13,
    name: 'Home Services',
    icon: Home,
    count: '560+ Services',
    color: 'text-cyan-600',
    type: 'service'
  },
  {
    id: 14,
    name: 'Photography',
    icon: Camera,
    count: '190+ Services',
    color: 'text-fuchsia-600',
    type: 'service'
  },
  {
    id: 15,
    name: 'Music & Entertainment',
    icon: Music,
    count: '145+ Services',
    color: 'text-violet-600',
    type: 'service'
  },
  {
    id: 16,
    name: 'Education & Tutoring',
    icon: BookOpen,
    count: '380+ Services',
    color: 'text-emerald-600',
    type: 'service'
  }
];

const CategoryGrid = () => {
  const navigate = useNavigate();

  const handleCategoryClick = (categoryName: string) => {
    navigate(`/suppliers?category=${encodeURIComponent(categoryName)}`);
  };

  return (
    <section className="py-16 bg-category-bg">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-heading font-bold text-foreground mb-4">
            Products & Services
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Browse products from suppliers and book on-demand services from trusted providers
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-6">
          {categories.map((category) => {
            const IconComponent = category.icon;
            return (
              <Card 
                key={category.id} 
                onClick={() => handleCategoryClick(category.name)}
                className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105 bg-supplier-card border-supplier-border hover:bg-category-hover"
              >
                <CardContent className="p-6 text-center">
                  <IconComponent className={`h-12 w-12 mx-auto mb-4 ${category.color}`} />
                  <h3 className="font-semibold text-foreground mb-2">
                    {category.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {category.count}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryGrid;