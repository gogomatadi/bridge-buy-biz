import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Upload, X, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProfileImageUploadProps {
  profileId: string;
  profileType: 'supplier' | 'service_provider';
  currentImages: string[];
  onImagesUpdate: (images: string[]) => void;
}

const ProfileImageUpload = ({ 
  profileId, 
  profileType, 
  currentImages, 
  onImagesUpdate 
}: ProfileImageUploadProps) => {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [maxImages, setMaxImages] = useState(3);
  const [isPremium, setIsPremium] = useState(false);
  const [images, setImages] = useState<string[]>(currentImages);

  useEffect(() => {
    checkSubscriptionLimits();
  }, []);

  useEffect(() => {
    setImages(currentImages);
  }, [currentImages]);

  const checkSubscriptionLimits = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get user's active subscription
      const { data: subscription } = await supabase
        .from('user_subscriptions')
        .select('plan_id, subscription_plans(name, features)')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (subscription?.subscription_plans) {
        const features = subscription.subscription_plans.features as any;
        const planName = subscription.subscription_plans.name;
        
        // Check if user is premium
        const premium = planName?.toLowerCase().includes('premium');
        setIsPremium(premium);
        
        // Set max images based on plan
        setMaxImages(features?.max_images || (premium ? 10 : 3));
      }
    } catch (error: any) {
      console.error('Error checking subscription:', error);
    }
  };

  const uploadImage = async (file: File) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to upload images",
          variant: "destructive",
        });
        return;
      }

      // Check image limit
      if (images.length >= maxImages) {
        toast({
          title: "Image limit reached",
          description: `Your current plan allows up to ${maxImages} images. ${!isPremium ? 'Upgrade to Premium for up to 10 images.' : ''}`,
          variant: "destructive",
        });
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: "Please upload an image file",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Image must be less than 5MB",
          variant: "destructive",
        });
        return;
      }

      setUploading(true);

      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('profile-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('profile-images')
        .getPublicUrl(fileName);

      // Update images array
      const newImages = [...images, publicUrl];
      setImages(newImages);

      // Update profile in database
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) throw updateError;

      onImagesUpdate(newImages);

      toast({
        title: "Success",
        description: "Image uploaded successfully",
      });

    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const deleteImage = async (imageUrl: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Extract filename from URL
      const urlParts = imageUrl.split('/');
      const fileName = `${urlParts[urlParts.length - 2]}/${urlParts[urlParts.length - 1]}`;

      // Delete from storage
      const { error: deleteError } = await supabase.storage
        .from('profile-images')
        .remove([fileName]);

      if (deleteError) throw deleteError;

      // Update images array
      const newImages = images.filter(img => img !== imageUrl);
      setImages(newImages);

      // Update profile in database
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) throw updateError;

      onImagesUpdate(newImages);

      toast({
        title: "Success",
        description: "Image deleted successfully",
      });

    } catch (error: any) {
      console.error('Delete error:', error);
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadImage(file);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          Profile Images
        </CardTitle>
        <CardDescription>
          Upload images to showcase your business. {isPremium ? 'Premium' : 'Free'} plan: {images.length}/{maxImages} images used
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isPremium && images.length >= 3 && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You've reached the free plan limit of 3 images. Upgrade to Premium to add up to 10 images.
            </AlertDescription>
          </Alert>
        )}

        {/* Image Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((image, index) => (
            <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
              <img 
                src={image} 
                alt={`Profile ${index + 1}`}
                className="w-full h-full object-cover"
              />
              <Button
                size="icon"
                variant="destructive"
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => deleteImage(image)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {/* Upload Button */}
          {images.length < maxImages && (
            <label className="relative aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors cursor-pointer flex items-center justify-center group">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
                disabled={uploading}
              />
              <div className="text-center p-4">
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground group-hover:text-primary transition-colors" />
                <p className="text-sm text-muted-foreground">
                  {uploading ? 'Uploading...' : 'Upload Image'}
                </p>
              </div>
            </label>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={isPremium ? "default" : "secondary"}>
            {isPremium ? 'Premium' : 'Free'} Plan
          </Badge>
          <span>• Max file size: 5MB</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileImageUpload;
