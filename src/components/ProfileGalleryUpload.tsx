import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Image as ImageIcon, Upload, X, Crown, AlertCircle, Loader2, GripVertical 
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

interface ProfileGalleryUploadProps {
  profileId: string;
  profileType: 'supplier' | 'provider';
  currentImages: string[];
  isPremium: boolean;
  onImagesUpdate: (images: string[]) => void;
}

interface SortableImageProps {
  id: string;
  url: string;
  index: number;
  onRemove: () => void;
}

const SortableImage: React.FC<SortableImageProps> = ({ id, url, index, onRemove }) => {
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
        isDragging ? 'border-primary shadow-lg' : 'border-border'
      }`}
    >
      <img 
        src={url} 
        alt={`Profile image ${index + 1}`}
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

      {/* Remove button */}
      <button
        onClick={onRemove}
        className="absolute top-2 right-2 p-1.5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label="Remove image"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Index badge */}
      {index === 0 && (
        <Badge className="absolute bottom-2 left-2 bg-primary text-primary-foreground">
          Main
        </Badge>
      )}
    </div>
  );
};

const ProfileGalleryUpload: React.FC<ProfileGalleryUploadProps> = ({
  profileId,
  profileType,
  currentImages,
  isPremium,
  onImagesUpdate
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Free users: 3 images, Premium users: 10 images
  const maxImages = isPremium ? 10 : 3;
  const remainingSlots = maxImages - currentImages.length;
  const usagePercentage = (currentImages.length / maxImages) * 100;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Check if adding this file would exceed the limit
    if (currentImages.length >= maxImages) {
      toast({
        title: "Upload limit reached",
        description: isPremium 
          ? `Premium accounts can upload up to ${maxImages} images.`
          : `Free accounts can upload up to ${maxImages} images. Upgrade to Premium for up to 10 images.`,
        variant: "destructive",
      });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: `${file.name} is not an image file.`,
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 10MB for cropping)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: `${file.name} exceeds the 10MB size limit.`,
        variant: "destructive",
      });
      return;
    }

    // Convert to data URL and open crop dialog
    const reader = new FileReader();
    reader.onload = () => {
      setImageToCrop(reader.result as string);
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setCropDialogOpen(false);
    setImageToCrop(null);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Get the authenticated user's ID for the storage path (required by RLS policy)
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('You must be logged in to upload images');
      }

      const fileExt = 'jpg';
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      setUploadProgress(30);

      const { error: uploadError } = await supabase.storage
        .from('profile-images')
        .upload(fileName, croppedBlob, {
          cacheControl: '3600',
          upsert: false,
          contentType: 'image/jpeg'
        });

      if (uploadError) {
        throw uploadError;
      }

      setUploadProgress(70);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('profile-images')
        .getPublicUrl(fileName);

      const newImages = [...currentImages, publicUrl];
      
      // Update profile in database
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) {
        throw updateError;
      }

      setUploadProgress(100);
      onImagesUpdate(newImages);
      
      toast({
        title: "Image uploaded",
        description: "Your image has been added to the gallery.",
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async (imageUrl: string, index: number) => {
    try {
      const newImages = currentImages.filter((_, i) => i !== index);
      
      // Update profile in database
      const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ profile_images: newImages })
        .eq('id', profileId);

      if (updateError) {
        throw updateError;
      }

      // Try to delete from storage
      try {
        const url = new URL(imageUrl);
        const pathParts = url.pathname.split('/profile-images/');
        if (pathParts.length > 1) {
          await supabase.storage
            .from('profile-images')
            .remove([decodeURIComponent(pathParts[1])]);
        }
      } catch (storageError) {
        console.warn('Could not delete from storage:', storageError);
      }

      onImagesUpdate(newImages);
      toast({
        title: "Image removed",
        description: "Image has been removed from your profile.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove image.",
        variant: "destructive",
      });
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = currentImages.findIndex((img) => img === active.id);
      const newIndex = currentImages.findIndex((img) => img === over.id);

      const reorderedImages = arrayMove(currentImages, oldIndex, newIndex);
      
      // Optimistically update UI
      onImagesUpdate(reorderedImages);

      // Persist to database
      try {
        const tableName = profileType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
        const { error: updateError } = await supabase
          .from(tableName)
          .update({ profile_images: reorderedImages })
          .eq('id', profileId);

        if (updateError) {
          throw updateError;
        }

        toast({
          title: "Order updated",
          description: "Image order has been saved.",
        });
      } catch (error: any) {
        // Revert on error
        onImagesUpdate(currentImages);
        toast({
          title: "Error",
          description: "Failed to save image order.",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Profile Gallery
              </CardTitle>
              <CardDescription>
                Showcase your work with up to {maxImages} images. Drag to reorder.
              </CardDescription>
            </div>
            <Badge variant={isPremium ? "default" : "secondary"}>
              {currentImages.length} / {maxImages} images
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Usage Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Storage used</span>
              <span className="font-medium">{currentImages.length} of {maxImages}</span>
            </div>
            <Progress value={usagePercentage} className="h-2" />
          </div>

          {/* Upgrade Banner for Free Users */}
          {!isPremium && currentImages.length >= 2 && (
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
              <Crown className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">Want more images?</p>
                <p className="text-sm text-muted-foreground mb-2">
                  Upgrade to Premium to upload up to 10 images and unlock analytics, promotions, and more.
                </p>
                <Button size="sm" onClick={() => navigate('/subscription')}>
                  Upgrade to Premium
                </Button>
              </div>
            </div>
          )}

          {/* Image Grid with Drag & Drop */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={currentImages} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {currentImages.map((imageUrl, index) => (
                  <SortableImage
                    key={imageUrl}
                    id={imageUrl}
                    url={imageUrl}
                    index={index}
                    onRemove={() => handleRemoveImage(imageUrl, index)}
                  />
                ))}

                {/* Upload Button - Show if under limit */}
                {remainingSlots > 0 && (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed"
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
                        <span className="text-xs">({remainingSlots} left)</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </SortableContext>
          </DndContext>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Upload Progress */}
          {isUploading && uploadProgress > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Uploading...</span>
                <span>{Math.round(uploadProgress)}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}

          {/* Help Text */}
          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <div>
              <p>Accepted formats: JPG, PNG, WEBP (max 10MB each)</p>
              <p>Tip: Drag images to reorder. The first image will be your main profile photo.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Crop Dialog */}
      {imageToCrop && (
        <ImageCropDialog
          open={cropDialogOpen}
          imageSrc={imageToCrop}
          onClose={() => {
            setCropDialogOpen(false);
            setImageToCrop(null);
          }}
          onCropComplete={handleCropComplete}
        />
      )}
    </>
  );
};

export default ProfileGalleryUpload;
