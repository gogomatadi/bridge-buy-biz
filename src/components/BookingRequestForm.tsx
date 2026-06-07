import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CalendarIcon, Clock, Crown, AlertCircle } from 'lucide-react';
import { format, getDay } from 'date-fns';
import { BusinessHours, DayHours, defaultBusinessHours } from './BusinessHoursInput';

const bookingSchema = z.object({
  customer_name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  customer_email: z.string().email('Invalid email address').max(255),
  customer_phone: z.string().optional(),
  service_type: z.string().min(1, 'Please select a service type'),
  service_description: z.string().min(10, 'Please describe your requirements').max(1000),
  customer_requirements: z.string().max(500).optional(),
  requested_date: z.date({ required_error: 'Please select a date' }),
  requested_time: z.string().min(1, 'Please select a time'),
  duration_minutes: z.number().min(30).max(480),
});

type BookingFormData = z.infer<typeof bookingSchema>;

interface BookingRequestFormProps {
  providerId: string;
  providerName: string;
  providerType: 'supplier' | 'service_provider';
  isPremium: boolean;
  serviceCategories?: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const allTimeSlots = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'
];

const dayIndexToName: Record<number, keyof BusinessHours> = {
  0: 'sunday',
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
};

const BookingRequestForm = ({
  providerId,
  providerName,
  providerType,
  isPremium,
  serviceCategories = [],
  open,
  onOpenChange,
}: BookingRequestFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [blockedSlots, setBlockedSlots] = useState<{ date: string; start_time: string; end_time: string }[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHours>(defaultBusinessHours);

  const form = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      customer_name: '',
      customer_email: '',
      customer_phone: '',
      service_type: '',
      service_description: '',
      customer_requirements: '',
      duration_minutes: 60,
    },
  });

  useEffect(() => {
    if (open && isPremium) {
      fetchBlockedSlots();
      fetchBusinessHours();
    }
  }, [open, isPremium, providerId]);

  const fetchBusinessHours = async () => {
    const table = providerType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
    const { data } = await supabase
      .from(table)
      .select('operating_hours')
      .eq('id', providerId)
      .single();

    if (data?.operating_hours && typeof data.operating_hours === 'object' && !Array.isArray(data.operating_hours)) {
      const operatingHours = data.operating_hours as Record<string, unknown>;
      if ('monday' in operatingHours) {
        setBusinessHours(operatingHours as unknown as BusinessHours);
      }
    }
  };

  const fetchBlockedSlots = async () => {
    const { data } = await supabase
      .from('calendar_availability')
      .select('date, start_time, end_time')
      .eq('provider_id', providerId)
      .eq('provider_type', providerType)
      .eq('is_blocked', true)
      .gte('date', new Date().toISOString().split('T')[0]);

    if (data) {
      setBlockedSlots(data);
    }
  };

  const isTimeSlotBlocked = (date: Date, time: string): boolean => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return blockedSlots.some(slot => {
      if (slot.date !== dateStr) return false;
      return time >= slot.start_time && time < slot.end_time;
    });
  };

  const getAvailableTimeSlots = (date: Date | undefined): string[] => {
    if (!date) return [];
    
    const dayIndex = getDay(date);
    const dayName = dayIndexToName[dayIndex];
    const dayHours = businessHours[dayName];
    
    if (!dayHours.isOpen) return [];
    
    return allTimeSlots.filter(time => {
      return time >= dayHours.openTime && time < dayHours.closeTime;
    });
  };

  const isDayOpen = (date: Date): boolean => {
    const dayIndex = getDay(date);
    const dayName = dayIndexToName[dayIndex];
    return businessHours[dayName].isOpen;
  };

  const onSubmit = async (data: BookingFormData) => {
    if (!isPremium) {
      toast({
        title: "Premium Feature",
        description: "Booking is only available for premium providers.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data: bookingData, error } = await supabase.from('bookings').insert({
        provider_id: providerId,
        provider_type: providerType,
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone || null,
        service_type: data.service_type,
        service_description: data.service_description,
        customer_requirements: data.customer_requirements || null,
        requested_date: format(data.requested_date, 'yyyy-MM-dd'),
        requested_time: data.requested_time,
        duration_minutes: data.duration_minutes,
        status: 'pending',
      }).select().single();

      if (error) throw error;

      // Track interaction for review eligibility
      await supabase.from('user_interactions').insert({
        user_email: data.customer_email,
        user_name: data.customer_name,
        provider_id: providerId,
        provider_type: providerType,
        interaction_type: 'booking',
        interaction_date: data.requested_date.toISOString(),
        booking_id: bookingData?.id,
      });

      // Send email notification
      await supabase.functions.invoke('send-booking-notification', {
        body: {
          providerId,
          providerType,
          bookingDetails: {
            customerName: data.customer_name,
            customerEmail: data.customer_email,
            serviceType: data.service_type,
            requestedDate: format(data.requested_date, 'PPP'),
            requestedTime: data.requested_time,
          },
          notificationType: 'new_booking',
        },
      });

      toast({
        title: "Booking Request Sent",
        description: "The provider will contact you soon to confirm your booking.",
      });

      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isPremium) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-primary" />
              Premium Feature
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-6">
            <Crown className="h-16 w-16 mx-auto text-primary/50 mb-4" />
            <p className="text-muted-foreground mb-4">
              Booking is only available for premium providers. Contact this provider directly using the phone or email options.
            </p>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const selectedDate = form.watch('requested_date');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Book a Service with {providerName}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customer_name"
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
                name="customer_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="customer_phone"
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
              name="service_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Type *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a service" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {serviceCategories.length > 0 ? (
                        serviceCategories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))
                      ) : (
                        <>
                          <SelectItem value="consultation">Consultation</SelectItem>
                          <SelectItem value="service">Service Request</SelectItem>
                          <SelectItem value="quote">Quote Discussion</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="service_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Please describe what you need..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="requested_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Preferred Date *</FormLabel>
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) => date < new Date()}
                      className="rounded-md border"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="requested_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Preferred Time *
                      </FormLabel>
                      {(() => {
                        const availableSlots = getAvailableTimeSlots(selectedDate);
                        if (availableSlots.length === 0) {
                          return (
                            <div className="col-span-3 text-center py-4 text-muted-foreground">
                              <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">This provider is closed on the selected day</p>
                            </div>
                          );
                        }
                        return (
                          <div className="grid grid-cols-3 gap-2 max-h-[200px] overflow-y-auto">
                            {availableSlots.map((time) => {
                              const isBlocked = selectedDate && isTimeSlotBlocked(selectedDate, time);
                              return (
                                <Button
                                  key={time}
                                  type="button"
                                  variant={field.value === time ? 'default' : 'outline'}
                                  size="sm"
                                  disabled={isBlocked}
                                  onClick={() => field.onChange(time)}
                                  className={isBlocked ? 'opacity-50 cursor-not-allowed' : ''}
                                >
                                  {time}
                                </Button>
                              );
                            })}
                          </div>
                        );
                      })()}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="duration_minutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Duration</FormLabel>
                      <Select
                        onValueChange={(v) => field.onChange(parseInt(v))}
                        defaultValue={field.value.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select duration" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="30">30 minutes</SelectItem>
                          <SelectItem value="60">1 hour</SelectItem>
                          <SelectItem value="90">1.5 hours</SelectItem>
                          <SelectItem value="120">2 hours</SelectItem>
                          <SelectItem value="180">3 hours</SelectItem>
                          <SelectItem value="240">4 hours</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="customer_requirements"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Special Requirements</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any special requirements or preferences..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Sending...' : 'Request Booking'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default BookingRequestForm;
