import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { 
  Image as ImageIcon, Upload, X, Crown, AlertCircle, Loader2, GripVertical,
  Package, Plus, Edit2, Trash2, Check, ShoppingBag
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ImageCropDialog from './ImageCropDialog';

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

interface GalleryProductsManagerProps {
  profileId: string;
  profileType: 'supplier' | 'provider';
  currentImages: string[];
  isPremium: boolean;
  supplierCategory?: string;
  onImagesUpdate: (images: string[]) => void;
}

interface SortableImageProps {
  id: string;
  url: string;
  index: number;
  isSelected: boolean;
  onRemove: () => void;
  onSelect: () => void;
  onCreateProduct: () => void;
}

const SortableImage: React.FC<SortableImageProps> = ({ 
  id, url, index, isSelected, onRemove, onSelect, onCreateProduct 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative aspect-square rounded-lg overflow-hidden border-2 group ${
        isDragging ? 'border-primary shadow-lg' : isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border'
      }`}
    >
      <img 
        src={url} 
        alt={`Gallery image ${index + 1}`}
        className="w-full h-full object-cover"
      />
      
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 left-2 p-1.5 bg-background/80 text-foreground rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      {/* Action buttons */}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onCreateProduct}
          className="p-1.5 bg-primary text-primary-foreground rounded-full"
          title="Create product from this image"
        >
          <ShoppingBag className="h-4 w-4" />
        </button>
        <button
          onClick={onRemove}
          className="p-1.5 bg-destructive text-destructive-foreground rounded-full"
          title="Remove image"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center pointer-events-none">
          <div className="bg-primary text-primary-foreground rounded-full p-1">
            <Check className="h-4 w-4" />
          </div>
        </div>
      )}

      {/* Index badge */}
      {index === 0 && (
        <Badge className="absolute bottom-2 left-2 bg-primary text-primary-foreground">
          Main
        </Badge>
      )}
    </div>
  );
};

const GalleryProductsManager: React.FC<GalleryProductsManagerProps> = ({
  profileId,
  profileType,
  currentImages,
  isPremium,
  supplierCategory,
  onImagesUpdate
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  
  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    price_unit: '',
    minimum_order_quantity: '',
    is_available: true,
  });

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Limits
  const maxImages = isPremium ? 10 : 3;
  const maxProducts = isPremium ? 20 : 3;
  const remainingImageSlots = maxImages - currentImages.length;
  const remainingProductSlots = maxProducts - products.length;
  const imageUsagePercentage = (currentImages.length / maxImages) * 100;
  const productUsagePercentage = (products.length / maxProducts) * 100;

  useEffect(() => {
    fetchProducts();
  }, [profileId]);

  const fetchProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const { data, error } = await supabase
        .from('supplier_products')
        .select('*')
        .eq('supplier_id', profileId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts((data || []).map(p => ({
        ...p,
        images: Array.isArray(p.images) ? p.images : [],
      })) as Product[]);
    } catch (error: any) {
      console.error('Error fetching products:', error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    if (currentImages.length >= maxImages) {
      toast({
        title: "Upload limit reached",
        description: isPremium 
          ? `Premium accounts can upload up to ${maxImages} images.`
          : `Free accounts can upload up to ${maxImages} images. Upgrade to Premium for more.`,
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({ title: "Invalid file type", description: "Please upload an image file.", variant: "destructive" });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10MB.", variant: "destructive" });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImageToCrop(reader.result as string);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropDialogOpen(false);
    setImageToCrop(null);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in to upload images');

      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
      setUploadProgress(30);

      const { error: uploadError } = await supabase.storage
        .from('profile-images')
        .upload(fileName, croppedBlob, { cacheControl: '3600', upsert: false, contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;
      setUploadProgress(70);

      const { data: { publicUrl } } = supabase.storage.from('profile-images').getPublicUrl(fileName);
      const newImages = [...currentImages, publicUrl];
      
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) throw updateError;

      setUploadProgress(100);
      onImagesUpdate(newImages);
      toast({ title: "Image uploaded", description: "Your image has been added to the gallery." });
    } catch (error: any) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async (imageUrl: string, index: number) => {
    try {
      const newImages = currentImages.filter((_, i) => i !== index);
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) throw updateError;

      try {
        const url = new URL(imageUrl);
        const pathParts = url.pathname.split('/profile-images/');
        if (pathParts.length > 1) {
          await supabase.storage.from('profile-images').remove([decodeURIComponent(pathParts[1])]);
        }
      } catch (storageError) {
        console.warn('Could not delete from storage:', storageError);
      }

      onImagesUpdate(newImages);
      setSelectedImages(prev => prev.filter(img => img !== imageUrl));
      toast({ title: "Image removed", description: "Image has been removed from your gallery." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = currentImages.findIndex((img) => img === active.id);
      const newIndex = currentImages.findIndex((img) => img === over.id);
      const reorderedImages = arrayMove(currentImages, oldIndex, newIndex);
      
      onImagesUpdate(reorderedImages);

      try {
        const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
        const { error: updateError } = await supabase
          .from(tableName)
          .update({ profile_images: reorderedImages })
          .eq('id', profileId);

        if (updateError) throw updateError;
        toast({ title: "Order updated", description: "Image order has been saved." });
      } catch (error: any) {
        onImagesUpdate(currentImages);
        toast({ title: "Error", description: "Failed to save image order.", variant: "destructive" });
      }
    }
  };

  // Product functions
  const resetProductForm = () => {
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

  const openProductDialog = (preselectedImage?: string) => {
    if (products.length >= maxProducts) {
      toast({
        title: 'Product limit reached',
        description: isPremium 
          ? `Premium accounts can have up to ${maxProducts} products.`
          : `Free accounts can have up to ${maxProducts} products. Upgrade for more.`,
        variant: 'destructive',
      });
      return;
    }
    resetProductForm();
    if (preselectedImage) {
      setSelectedImages([preselectedImage]);
    }
    setProductDialogOpen(true);
  };

  const openEditProductDialog = (product: Product) => {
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
    setProductDialogOpen(true);
  };

  const toggleImageSelection = (imageUrl: string) => {
    setSelectedImages(prev => {
      if (prev.includes(imageUrl)) return prev.filter(img => img !== imageUrl);
      if (prev.length >= 3) {
        toast({ title: 'Image limit', description: 'Max 3 images per product.', variant: 'destructive' });
        return prev;
      }
      return [...prev, imageUrl];
    });
  };

  const generateDescription = () => {
    if (selectedImages.length === 0) {
      toast({ title: 'No images', description: 'Select images first.', variant: 'destructive' });
      return;
    }
    const base = formData.name ? `High-quality ${formData.name.toLowerCase()}` : 'Quality product';
    const cat = supplierCategory ? ` in the ${supplierCategory} category` : '';
    const img = selectedImages.length > 1 
      ? `. View our ${selectedImages.length} product images.`
      : `. See our product image for details.`;
    setFormData(prev => ({ ...prev, description: `${base}${cat}${img}` }));
    toast({ title: 'Description generated' });
  };

  const handleSaveProduct = async () => {
    if (!formData.name.trim()) {
      toast({ title: 'Name required', variant: 'destructive' });
      return;
    }

    setIsSavingProduct(true);
    try {
      const productData = {
        supplier_id: profileId,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        category: supplierCategory || 'General',
        price: formData.price ? parseFloat(formData.price) : null,
        price_unit: formData.price_unit || null,
        minimum_order_quantity: formData.minimum_order_quantity ? parseFloat(formData.minimum_order_quantity) : null,
        is_available: formData.is_available,
        images: selectedImages,
      };

      if (editingProduct) {
        const { error } = await supabase.from('supplier_products').update(productData).eq('id', editingProduct.id);
        if (error) throw error;
        toast({ title: 'Product updated' });
      } else {
        const { error } = await supabase.from('supplier_products').insert(productData);
        if (error) throw error;
        toast({ title: 'Product added' });
      }

      setProductDialogOpen(false);
      resetProductForm();
      fetchProducts();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSavingProduct(false);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      const { error } = await supabase.from('supplier_products').delete().eq('id', productId);
      if (error) throw error;
      toast({ title: 'Product deleted' });
      fetchProducts();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <ImageIcon className="h-6 w-6" />
              Gallery & Products
            </h2>
            <p className="text-muted-foreground mt-1">
              Upload images and create products from your gallery
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading || remainingImageSlots <= 0}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Image
            </Button>
            <Button onClick={() => openProductDialog()} disabled={remainingProductSlots <= 0}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Usage Stats */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Gallery Images
                </span>
                <Badge variant={isPremium ? 'default' : 'secondary'}>
                  {currentImages.length} / {maxImages}
                </Badge>
              </div>
              <Progress value={imageUsagePercentage} className="h-2" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Products
                </span>
                <Badge variant={isPremium ? 'default' : 'secondary'}>
                  {products.length} / {maxProducts}
                </Badge>
              </div>
              <Progress value={productUsagePercentage} className="h-2" />
            </CardContent>
          </Card>
        </div>

        {/* Upgrade Banner */}
        {!isPremium && (currentImages.length >= 2 || products.length >= 2) && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
            <Crown className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium">Want more?</p>
              <p className="text-sm text-muted-foreground mb-2">
                Upgrade to Premium for up to 10 images and 20 products.
              </p>
              <Button size="sm" onClick={() => navigate('/subscription')}>Upgrade to Premium</Button>
            </div>
          </div>
        )}

        {/* Gallery Grid */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your Gallery</CardTitle>
            <CardDescription>
              Drag to reorder. Click the bag icon to create a product from an image.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={currentImages} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {currentImages.map((imageUrl, index) => (
                    <SortableImage
                      key={imageUrl}
                      id={imageUrl}
                      url={imageUrl}
                      index={index}
                      isSelected={selectedImages.includes(imageUrl)}
                      onRemove={() => handleRemoveImage(imageUrl, index)}
                      onSelect={() => toggleImageSelection(imageUrl)}
                      onCreateProduct={() => openProductDialog(imageUrl)}
                    />
                  ))}

                  {remainingImageSlots > 0 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary disabled:opacity-50"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="h-8 w-8 animate-spin" />
                          <span className="text-xs">Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-8 w-8" />
                          <span className="text-xs">Add Photo</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </SortableContext>
            </DndContext>

            {currentImages.length === 0 && !isUploading && (
              <div className="text-center py-8">
                <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-2">No images yet</p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Your First Image
                </Button>
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />

            {isUploading && uploadProgress > 0 && (
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Uploading...</span>
                  <span>{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Products Grid */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Your Products
            </CardTitle>
            <CardDescription>
              Products created from your gallery images
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingProducts ? (
              <div className="text-center py-8">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="text-muted-foreground">Loading products...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-2">No products yet</p>
                <p className="text-sm text-muted-foreground mb-4">
                  Upload gallery images, then create products from them.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => (
                  <Card key={product.id} className="overflow-hidden">
                    {product.images.length > 0 ? (
                      <div className="aspect-video w-full overflow-hidden bg-muted">
                        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="aspect-video w-full bg-muted flex items-center justify-center">
                        <ImageIcon className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                    )}
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold truncate flex-1">{product.name}</h3>
                        <Badge variant={product.is_available ? 'default' : 'secondary'}>
                          {product.is_available ? 'Active' : 'Hidden'}
                        </Badge>
                      </div>
                      
                      {product.price && (
                        <p className="text-lg font-bold text-primary">
                          R{product.price.toFixed(2)}
                          {product.price_unit && <span className="text-xs font-normal text-muted-foreground ml-1">/{product.price_unit}</span>}
                        </p>
                      )}

                      {product.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
                      )}

                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => openEditProductDialog(product)}>
                          <Edit2 className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteProduct(product.id)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Help Text */}
        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <p>
            Tip: Upload images to your gallery first, then create products from them. 
            Products share images from your gallery to save storage space.
          </p>
        </div>
      </div>

      {/* Crop Dialog */}
      {imageToCrop && (
        <ImageCropDialog
          open={cropDialogOpen}
          imageSrc={imageToCrop}
          onClose={() => { setCropDialogOpen(false); setImageToCrop(null); }}
          onCropComplete={handleCropComplete}
        />
      )}

      {/* Product Dialog */}
      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Premium Cleaning Solution"
              />
            </div>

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
                  placeholder="e.g., kg, litre"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="moq">Min. Order</Label>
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Product Images (from gallery)</Label>
                <span className="text-xs text-muted-foreground">{selectedImages.length}/3 selected</span>
              </div>
              
              {currentImages.length === 0 ? (
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <ImageIcon className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                  <p className="text-sm text-muted-foreground">Upload gallery images first</p>
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto p-1">
                  {currentImages.map((imageUrl, index) => {
                    const isSelected = selectedImages.includes(imageUrl);
                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => toggleImageSelection(imageUrl)}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <img src={imageUrl} alt={`Gallery ${index + 1}`} className="w-full h-full object-cover" />
                        {isSelected && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="bg-primary text-primary-foreground rounded-full p-0.5">
                              <Check className="h-3 w-3" />
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="description">Description</Label>
                <Button type="button" variant="ghost" size="sm" onClick={generateDescription} disabled={selectedImages.length === 0}>
                  <ImageIcon className="h-3 w-3 mr-1" />
                  Generate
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

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="is_available">Available for purchase</Label>
                <p className="text-xs text-muted-foreground">Hidden products won't appear publicly</p>
              </div>
              <Switch
                id="is_available"
                checked={formData.is_available}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_available: checked }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setProductDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveProduct} disabled={isSavingProduct}>
              {isSavingProduct ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default GalleryProductsManager;
