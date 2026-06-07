import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Package, Plus, Edit2, Trash2, Crown, Check, Image as ImageIcon, 
  AlertCircle, Loader2 
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface Product {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number | null;
  price_unit: string | null;
  images: string[];
  is_available: boolean;
  minimum_order_quantity: number | null;
}

interface ProductManagementProps {
  supplierId: string;
  isPremium: boolean;
  galleryImages: string[];
  supplierCategory?: string;
}

const ProductManagement: React.FC<ProductManagementProps> = ({
  supplierId,
  isPremium,
  galleryImages,
  supplierCategory,
}) => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    price_unit: '',
    minimum_order_quantity: '',
    is_available: true,
  });

  // Free: 3 products, Premium: 20 products
  const maxProducts = isPremium ? 20 : 3;
  const remainingSlots = maxProducts - products.length;
  const usagePercentage = (products.length / maxProducts) * 100;

  useEffect(() => {
    fetchProducts();
  }, [supplierId]);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('supplier_products')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setProducts((data || []).map(p => ({
        ...p,
        images: Array.isArray(p.images) ? p.images : [],
      })) as Product[]);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to load products',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      price_unit: '',
      minimum_order_quantity: '',
      is_available: true,
    });
    setSelectedImages([]);
    setEditingProduct(null);
  };

  const openAddDialog = () => {
    if (products.length >= maxProducts) {
      toast({
        title: 'Product limit reached',
        description: isPremium 
          ? `Premium accounts can have up to ${maxProducts} products.`
          : `Free accounts can have up to ${maxProducts} products. Upgrade to Premium for up to 20 products.`,
        variant: 'destructive',
      });
      return;
    }
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price?.toString() || '',
      price_unit: product.price_unit || '',
      minimum_order_quantity: product.minimum_order_quantity?.toString() || '',
      is_available: product.is_available,
    });
    setSelectedImages(product.images || []);
    setDialogOpen(true);
  };

  const toggleImageSelection = (imageUrl: string) => {
    setSelectedImages(prev => {
      if (prev.includes(imageUrl)) {
        return prev.filter(img => img !== imageUrl);
      }
      // Max 3 images per product to save space
      if (prev.length >= 3) {
        toast({
          title: 'Image limit',
          description: 'You can select up to 3 images per product.',
          variant: 'destructive',
        });
        return prev;
      }
      return [...prev, imageUrl];
    });
  };

  const generateDescriptionFromImages = () => {
    if (selectedImages.length === 0) {
      toast({
        title: 'No images selected',
        description: 'Select gallery images first to generate a description.',
        variant: 'destructive',
      });
      return;
    }
    
    const baseDescription = formData.name 
      ? `High-quality ${formData.name.toLowerCase()}` 
      : 'Quality product';
    
    const categoryText = supplierCategory 
      ? ` in the ${supplierCategory} category` 
      : '';
    
    const imageCount = selectedImages.length;
    const galleryText = imageCount > 1 
      ? `. View our ${imageCount} product images to see the quality and details.`
      : `. See our product image for quality and details.`;

    setFormData(prev => ({
      ...prev,
      description: `${baseDescription}${categoryText}${galleryText}`,
    }));

    toast({
      title: 'Description generated',
      description: 'Product description has been created from your gallery.',
    });
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Name required',
        description: 'Please enter a product name.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      const productData = {
        supplier_id: supplierId,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category: supplierCategory || 'General',
        price: formData.price ? parseFloat(formData.price) : null,
        price_unit: formData.price_unit || null,
        minimum_order_quantity: formData.minimum_order_quantity 
          ? parseFloat(formData.minimum_order_quantity) 
          : null,
        is_available: formData.is_available,
        images: selectedImages,
      };

      if (editingProduct) {
        const { error } = await supabase
          .from('supplier_products')
          .update(productData)
          .eq('id', editingProduct.id);

        if (error) throw error;

        toast({
          title: 'Product updated',
          description: 'Your product has been updated.',
        });
      } else {
        const { error } = await supabase
          .from('supplier_products')
          .insert(productData);

        if (error) throw error;

        toast({
          title: 'Product added',
          description: 'Your product has been added.',
        });
      }

      setDialogOpen(false);
      resetForm();
      fetchProducts();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save product.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      const { error } = await supabase
        .from('supplier_products')
        .delete()
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: 'Product deleted',
        description: 'Product has been removed.',
      });

      fetchProducts();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-muted-foreground">Loading products...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Products & Services
              </CardTitle>
              <CardDescription>
                Manage your product catalog. {isPremium ? 'Premium: up to 20 products.' : 'Free: up to 3 products.'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={isPremium ? 'default' : 'secondary'}>
                {products.length} / {maxProducts}
              </Badge>
              <Button onClick={openAddDialog} disabled={remainingSlots <= 0}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Usage Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Products used</span>
              <span className="font-medium">{products.length} of {maxProducts}</span>
            </div>
            <Progress value={usagePercentage} className="h-2" />
          </div>

          {/* Upgrade Banner */}
          {!isPremium && products.length >= 2 && (
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
              <Crown className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Need more products?</p>
                <p className="text-sm text-muted-foreground mb-2">
                  Upgrade to Premium to list up to 20 products and unlock analytics, promotions, and more.
                </p>
                <Button size="sm" variant="default">
                  Upgrade to Premium
                </Button>
              </div>
            </div>
          )}

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-2">No products yet</p>
              <p className="text-sm text-muted-foreground mb-4">
                Add your first product to showcase to potential customers.
              </p>
              <Button onClick={openAddDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Product
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => (
                <Card key={product.id} className="overflow-hidden">
                  {product.images.length > 0 ? (
                    <div className="aspect-video w-full overflow-hidden bg-muted">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video w-full bg-muted flex items-center justify-center">
                      <ImageIcon className="h-8 w-8 text-muted-foreground opacity-50" />
                    </div>
                  )}
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{product.name}</h3>
                        <Badge variant="outline" className="text-xs mt-1">
                          {product.category}
                        </Badge>
                      </div>
                      <Badge variant={product.is_available ? 'default' : 'secondary'}>
                        {product.is_available ? 'Active' : 'Hidden'}
                      </Badge>
                    </div>
                    
                    {product.price && (
                      <p className="text-lg font-bold text-primary">
                        R{product.price.toFixed(2)}
                        {product.price_unit && (
                          <span className="text-xs font-normal text-muted-foreground ml-1">
                            /{product.price_unit}
                          </span>
                        )}
                      </p>
                    )}

                    {product.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {product.description}
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1"
                        onClick={() => openEditDialog(product)}
                      >
                        <Edit2 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => deleteProduct(product.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Help Text */}
          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <p>
              Products use images from your gallery to save storage. 
              Upload images in the Gallery tab first, then link them to products here.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Basic Info */}
            <div className="space-y-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Premium Cleaning Solution"
              />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price (ZAR)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price_unit">Unit</Label>
                <Input
                  id="price_unit"
                  value={formData.price_unit}
                  onChange={(e) => setFormData(prev => ({ ...prev, price_unit: e.target.value }))}
                  placeholder="e.g., kg, litre, unit"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="moq">Min. Order Qty</Label>
                <Input
                  id="moq"
                  type="number"
                  min="1"
                  value={formData.minimum_order_quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, minimum_order_quantity: e.target.value }))}
                  placeholder="1"
                />
              </div>
            </div>

            {/* Gallery Image Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Product Images (select from gallery)</Label>
                <span className="text-xs text-muted-foreground">
                  {selectedImages.length}/3 selected
                </span>
              </div>
              
              {galleryImages.length === 0 ? (
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <ImageIcon className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                  <p className="text-sm text-muted-foreground">
                    No gallery images available. Upload images in the Gallery tab first.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {galleryImages.map((imageUrl, index) => {
                    const isSelected = selectedImages.includes(imageUrl);
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => toggleImageSelection(imageUrl)}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          isSelected 
                            ? 'border-primary ring-2 ring-primary/20' 
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <img
                          src={imageUrl}
                          alt={`Gallery ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="bg-primary text-primary-foreground rounded-full p-1">
                              <Check className="h-4 w-4" />
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="description">Description</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  onClick={generateDescriptionFromImages}
                  disabled={selectedImages.length === 0}
                >
                  <ImageIcon className="h-3 w-3 mr-1" />
                  Generate from gallery
                </Button>
              </div>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe your product..."
                rows={3}
              />
            </div>

            {/* Availability */}
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="is_available">Available for purchase</Label>
                <p className="text-xs text-muted-foreground">
                  Hidden products won't appear in your public profile
                </p>
              </div>
              <Switch
                id="is_available"
                checked={formData.is_available}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_available: checked }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProductManagement;
