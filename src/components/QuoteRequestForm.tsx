import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const quoteRequestSchema = z.object({
  requester_name: z.string().min(2, 'Name is required'),
  requester_email: z.string().email('Valid email is required'),
  requester_phone: z.string().optional(),
  company_name: z.string().optional(),
  message: z.string().min(10, 'Please provide more details about your request'),
});

type QuoteRequestFormData = z.infer<typeof quoteRequestSchema>;

interface QuoteRequestFormProps {
  supplierId: string;
  supplierName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const QuoteRequestForm: React.FC<QuoteRequestFormProps> = ({
  supplierId,
  supplierName,
  open,
  onOpenChange,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();

  // Check authentication status when dialog opens
  React.useEffect(() => {
    if (open) {
      supabase.auth.getUser().then(({ data: { user } }) => {
        setIsAuthenticated(!!user);
        if (!user) {
          toast({
            title: "Login required",
            description: "Please log in to request a quote from suppliers.",
            variant: "destructive",
          });
          setTimeout(() => onOpenChange(false), 2000);
        }
      });
    }
  }, [open, toast, onOpenChange]);

  const form = useForm<QuoteRequestFormData>({
    resolver: zodResolver(quoteRequestSchema),
  });

  const onSubmit = async (data: QuoteRequestFormData) => {
    setIsLoading(true);
    try {
      // Get current user - now required for security
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (!user || authError) {
        toast({
          title: "Authentication required",
          description: "Please log in to send a quote request.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Get business profile
      const { data: businessProfile } = await supabase
        .from('business_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      const businessId = businessProfile?.id || null;

      // Create quote request
      const { error } = await supabase
        .from('quote_requests')
        .insert({
          supplier_id: supplierId,
          business_id: businessId,
          requester_name: data.requester_name,
          requester_email: data.requester_email,
          requester_phone: data.requester_phone || null,
          company_name: data.company_name || null,
          message: data.message,
        });

      if (error) throw error;

      // Track interaction for review eligibility
      await supabase.from('user_interactions').insert({
        user_email: data.requester_email,
        user_name: data.requester_name,
        user_id: user?.id || null,
        provider_id: supplierId,
        provider_type: 'supplier',
        interaction_type: 'quote_request',
      });

      // Update supplier quote request count
      const { data: supplierData } = await supabase
        .from('supplier_profiles')
        .select('quote_requests')
        .eq('id', supplierId)
        .single();

      if (supplierData) {
        await supabase
          .from('supplier_profiles')
          .update({ quote_requests: (supplierData.quote_requests || 0) + 1 })
          .eq('id', supplierId);
      }

      toast({
        title: "Quote request sent!",
        description: `${supplierName} will contact you soon.`,
      });

      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error sending request",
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
          <DialogTitle>Request a Quote</DialogTitle>
          <DialogDescription>
            {isAuthenticated 
              ? `Send a quote request to ${supplierName}. They'll get back to you soon.`
              : "You must be logged in to request quotes from suppliers."
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="requester_name"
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
              name="requester_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="requester_phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <Input placeholder="+27 12 345 6789" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="company_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Company" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Please describe what you need..."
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
              <Button type="submit" disabled={isLoading} className="flex-1">
                {isLoading ? 'Sending...' : 'Send Request'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default QuoteRequestForm;
