import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Star, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const reviewSchema = z.object({
  reviewer_name: z.string().min(2, 'Name is required'),
  reviewer_email: z.string().email('Valid email is required'),
  rating: z.number().min(1, 'Please select a rating').max(5),
  comment: z.string().optional(),
});

type ReviewFormData = z.infer<typeof reviewSchema>;

interface ReviewFormProps {
  supplierId: string;
  supplierName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const ReviewForm: React.FC<ReviewFormProps> = ({
  supplierId,
  supplierName,
  open,
  onOpenChange,
  onSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isEligible, setIsEligible] = useState<boolean | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const { toast } = useToast();

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 0,
      reviewer_name: '',
      reviewer_email: '',
      comment: '',
    },
  });

  const rating = form.watch('rating');
  const email = form.watch('reviewer_email');

  // Check eligibility when email changes
  useEffect(() => {
    const checkEligibility = async () => {
      if (!email || !z.string().email().safeParse(email).success) {
        setIsEligible(null);
        return;
      }

      setCheckingEligibility(true);
      try {
        const { data, error } = await supabase
          .from('user_interactions')
          .select('id, interaction_type, interaction_date')
          .eq('user_email', email)
          .eq('provider_id', supplierId)
          .limit(1);

        if (error) throw error;
        setIsEligible(data && data.length > 0);
      } catch (error) {
        console.error('Error checking eligibility:', error);
        setIsEligible(null);
      } finally {
        setCheckingEligibility(false);
      }
    };

    const debounce = setTimeout(checkEligibility, 500);
    return () => clearTimeout(debounce);
  }, [email, supplierId]);

  const onSubmit = async (data: ReviewFormData) => {
    if (!isEligible) {
      toast({
        title: "Cannot submit review",
        description: "You must have interacted with this supplier (booked, requested a quote, or sent a message) before leaving a review.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let businessId = null;

      if (user) {
        const { data: businessProfile } = await supabase
          .from('business_profiles')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        businessId = businessProfile?.id || null;
      }

      const { error } = await supabase
        .from('supplier_reviews')
        .insert({
          supplier_id: supplierId,
          business_id: businessId,
          reviewer_name: data.reviewer_name,
          reviewer_email: data.reviewer_email,
          rating: data.rating,
          comment: data.comment || null,
          is_verified: true, // Verified since we checked interactions
        });

      if (error) throw error;

      // Update supplier rating
      const { data: reviews } = await supabase
        .from('supplier_reviews')
        .select('rating')
        .eq('supplier_id', supplierId);

      if (reviews) {
        const avgRating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
        await supabase
          .from('supplier_profiles')
          .update({ 
            overall_rating: avgRating,
            total_orders: reviews.length 
          })
          .eq('id', supplierId);
      }

      toast({
        title: "Review submitted!",
        description: "Thank you for your feedback.",
      });

      form.reset();
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error submitting review",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Write a Review</DialogTitle>
          <DialogDescription>
            Share your experience with {supplierName}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reviewer_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reviewer_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                  {checkingEligibility && (
                    <p className="text-xs text-muted-foreground">Checking eligibility...</p>
                  )}
                </FormItem>
              )}
            />

            {/* Eligibility Alert */}
            {isEligible === false && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You must have booked an appointment, requested a quote, or sent a message to this supplier before leaving a review.
                </AlertDescription>
              </Alert>
            )}

            {isEligible === true && (
              <Alert className="border-green-500 bg-green-50 text-green-700">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <AlertDescription>
                  You're eligible to leave a review based on your previous interaction.
                </AlertDescription>
              </Alert>
            )}

            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating *</FormLabel>
                  <FormControl>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => field.onChange(star)}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                          className="focus:outline-none"
                        >
                          <Star
                            className={`h-8 w-8 transition-colors ${
                              star <= (hoveredRating || rating)
                                ? 'text-yellow-500 fill-current'
                                : 'text-muted'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Review (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell us about your experience..."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isLoading || !isEligible} 
                className="flex-1"
              >
                {isLoading ? 'Submitting...' : 'Submit Review'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewForm;
