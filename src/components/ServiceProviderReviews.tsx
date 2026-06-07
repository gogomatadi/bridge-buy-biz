import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Star, MessageSquare, ThumbsUp, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import ServiceProviderReviewForm from './ServiceProviderReviewForm';
import ServiceProviderReviewDetailDialog from './ServiceProviderReviewDetailDialog';
import { format } from 'date-fns';

interface Review {
  id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  provider_response: string;
  responded_at: string;
  is_verified: boolean;
  created_at: string;
}

interface ServiceProviderReviewsProps {
  providerId: string;
  providerName: string;
  averageRating: number;
  totalReviews?: number;
}

const ServiceProviderReviews: React.FC<ServiceProviderReviewsProps> = ({ 
  providerId, 
  providerName,
  averageRating,
  totalReviews = 0
}) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchReviews();
  }, [providerId]);

  const fetchReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('service_provider_reviews')
        .select('*')
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setReviews(data || []);
    } catch (error: any) {
      // Table might not exist yet, just set empty
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating
                ? 'text-yellow-500 fill-current'
                : 'text-muted'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Reviews & Ratings
            </CardTitle>
            <CardDescription>
              See what customers are saying about {providerName}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setReviewDetailOpen(true)}>
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
            <Button onClick={() => setReviewFormOpen(true)}>
              Write Review
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Rating Summary - Clickable */}
        <Card 
          className="bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
          onClick={() => setReviewDetailOpen(true)}
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary">
                  {averageRating.toFixed(1)}
                </div>
                <div className="flex justify-center mt-1">
                  {renderStars(Math.round(averageRating))}
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </p>
              </div>
              <Separator orientation="vertical" className="h-16" />
              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((rating) => {
                  const count = reviews.filter(r => r.rating === rating).length;
                  const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                  return (
                    <div key={rating} className="flex items-center gap-2">
                      <span className="text-sm w-12">{rating} star</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground w-8 text-right">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reviews List */}
        {isLoading ? (
          <div className="text-center py-4">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No reviews yet. Be the first to review!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.slice(0, 3).map((review) => (
              <Card key={review.id}>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{review.reviewer_name}</p>
                        {review.is_verified && (
                          <Badge variant="secondary" className="text-xs">
                            <ThumbsUp className="h-3 w-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {renderStars(review.rating)}
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(review.created_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {review.comment && (
                    <p className="text-sm text-muted-foreground">
                      {review.comment}
                    </p>
                  )}

                  {review.provider_response && (
                    <div className="bg-muted/50 rounded-lg p-3 mt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-xs">
                          Response from {providerName}
                        </Badge>
                        {review.responded_at && (
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(review.responded_at), 'MMM d, yyyy')}
                          </span>
                        )}
                      </div>
                      <p className="text-sm">{review.provider_response}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>

      <ServiceProviderReviewForm
        providerId={providerId}
        providerName={providerName}
        open={reviewFormOpen}
        onOpenChange={setReviewFormOpen}
        onSuccess={fetchReviews}
      />

      <ServiceProviderReviewDetailDialog
        providerId={providerId}
        providerName={providerName}
        averageRating={averageRating}
        open={reviewDetailOpen}
        onOpenChange={setReviewDetailOpen}
      />
    </Card>
  );
};

export default ServiceProviderReviews;
