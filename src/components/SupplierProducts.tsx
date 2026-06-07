import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, ShoppingCart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  price_unit: string;
  images: string[];
  is_available: boolean;
  minimum_order_quantity: number;
}

interface SupplierProductsProps {
  supplierId: string;
  onRequestQuote: () => void;
}

const SupplierProducts: React.FC<SupplierProductsProps> = ({ supplierId, onRequestQuote }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('supplier_products')
        .select('*')
        .eq('supplier_id', supplierId)
        .eq('is_available', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const productsData = (data || []).map(product => ({
        ...product,
        images: Array.isArray(product.images) ? product.images : []
      })) as Product[];
      
      setProducts(productsData);
    } catch (error: any) {
      toast({
        title: "Error loading products",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div className="text-center py-4">Loading products...</div>;
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Products & Services
        </CardTitle>
        <CardDescription>
          Browse our available products and request a quote
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-4">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden">
              {product.images.length > 0 && (
                <div className="aspect-video w-full overflow-hidden bg-muted">
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{product.name}</CardTitle>
                    <Badge variant="outline" className="mt-1">
                      {product.category}
                    </Badge>
                  </div>
                  {product.price && (
                    <div className="text-right">
                      <div className="text-xl font-bold text-primary">
                        R{product.price.toFixed(2)}
                      </div>
                      {product.price_unit && (
                        <div className="text-xs text-muted-foreground">
                          per {product.price_unit}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              {product.description && (
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {product.description}
                  </p>
                  {product.minimum_order_quantity && (
                    <p className="text-xs text-muted-foreground">
                      Min. order: {product.minimum_order_quantity} {product.price_unit || 'units'}
                    </p>
                  )}
                  <Button 
                    size="sm" 
                    className="w-full"
                    onClick={onRequestQuote}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Request Quote
                  </Button>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SupplierProducts;
