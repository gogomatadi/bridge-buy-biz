import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Calendar as CalendarIcon, Clock, Check, X, MessageSquare, 
  RefreshCw, User, Mail, Phone, Crown 
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Booking {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  service_type: string | null;
  service_description: string | null;
  customer_requirements: string | null;
  requested_date: string;
  requested_time: string;
  duration_minutes: number | null;
  status: string;
  proposed_new_date: string | null;
  proposed_new_time: string | null;
  provider_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
}

interface BookingManagementProps {
  providerId: string;
  providerType: 'supplier' | 'service_provider';
  isPremium: boolean;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
  confirmed: 'bg-green-500/10 text-green-600 border-green-500/20',
  rejected: 'bg-red-500/10 text-red-600 border-red-500/20',
  rescheduled: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  completed: 'bg-primary/10 text-primary border-primary/20',
  cancelled: 'bg-muted text-muted-foreground border-muted',
};

const BookingManagement = ({ providerId, providerType, isPremium }: BookingManagementProps) => {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionType, setActionType] = useState<'accept' | 'reject' | 'reschedule' | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | undefined>();
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (isPremium) {
      fetchBookings();
    }
  }, [providerId, isPremium]);

  const fetchBookings = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('provider_id', providerId)
      .eq('provider_type', providerType)
      .order('requested_date', { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load bookings",
        variant: "destructive",
      });
    } else {
      setBookings(data || []);
    }
    setIsLoading(false);
  };

  const handleAction = async () => {
    if (!selectedBooking) return;

    try {
      let updateData: any = {};
      let notificationType = '';

      switch (actionType) {
        case 'accept':
          updateData = { status: 'confirmed', provider_notes: notes || null };
          notificationType = 'booking_confirmed';
          break;
        case 'reject':
          updateData = { status: 'rejected', rejection_reason: rejectionReason };
          notificationType = 'booking_rejected';
          break;
        case 'reschedule':
          if (!rescheduleDate || !rescheduleTime) {
            toast({ title: "Error", description: "Please select new date and time", variant: "destructive" });
            return;
          }
          updateData = {
            status: 'rescheduled',
            proposed_new_date: format(rescheduleDate, 'yyyy-MM-dd'),
            proposed_new_time: rescheduleTime,
            provider_notes: notes || null,
          };
          notificationType = 'booking_rescheduled';
          break;
      }

      const { error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', selectedBooking.id);

      if (error) throw error;

      // Send email notification
      await supabase.functions.invoke('send-booking-notification', {
        body: {
          providerId,
          providerType,
          bookingId: selectedBooking.id,
          customerEmail: selectedBooking.customer_email,
          customerName: selectedBooking.customer_name,
          notificationType,
          details: {
            originalDate: selectedBooking.requested_date,
            originalTime: selectedBooking.requested_time,
            newDate: rescheduleDate ? format(rescheduleDate, 'PPP') : null,
            newTime: rescheduleTime || null,
            notes,
            rejectionReason,
          },
        },
      });

      toast({
        title: "Success",
        description: `Booking ${actionType === 'accept' ? 'confirmed' : actionType === 'reject' ? 'rejected' : 'rescheduled'} successfully`,
      });

      fetchBookings();
      closeDialog();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const closeDialog = () => {
    setSelectedBooking(null);
    setActionType(null);
    setRescheduleDate(undefined);
    setRescheduleTime('');
    setNotes('');
    setRejectionReason('');
  };

  const openAction = (booking: Booking, type: 'accept' | 'reject' | 'reschedule') => {
    setSelectedBooking(booking);
    setActionType(type);
  };

  if (!isPremium) {
    return (
      <Card className="border-2 border-primary/20">
        <CardContent className="py-12 text-center">
          <Crown className="h-16 w-16 mx-auto text-primary/50 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Premium Feature</h3>
          <p className="text-muted-foreground mb-4">
            Upgrade to Premium to accept bookings from customers
          </p>
          <Button>
            <Crown className="h-4 w-4 mr-2" />
            Upgrade to Premium
          </Button>
        </CardContent>
      </Card>
    );
  }

  const pendingBookings = bookings.filter(b => b.status === 'pending');
  const upcomingBookings = bookings.filter(b => ['confirmed', 'rescheduled'].includes(b.status));
  const pastBookings = bookings.filter(b => ['completed', 'rejected', 'cancelled'].includes(b.status));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="h-6 w-6" />
          Booking Management
        </h2>
        <Button variant="outline" size="sm" onClick={fetchBookings}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending" className="relative">
            Pending
            {pendingBookings.length > 0 && (
              <Badge className="ml-2 bg-yellow-500">{pendingBookings.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {isLoading ? (
            <Card><CardContent className="py-8 text-center">Loading...</CardContent></Card>
          ) : pendingBookings.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No pending booking requests
              </CardContent>
            </Card>
          ) : (
            pendingBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onAccept={() => openAction(booking, 'accept')}
                onReject={() => openAction(booking, 'reject')}
                onReschedule={() => openAction(booking, 'reschedule')}
                showActions
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingBookings.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No upcoming bookings
              </CardContent>
            </Card>
          ) : (
            upcomingBookings.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {pastBookings.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No past bookings
              </CardContent>
            </Card>
          ) : (
            pastBookings.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Action Dialog */}
      <Dialog open={!!actionType} onOpenChange={() => closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'accept' && 'Confirm Booking'}
              {actionType === 'reject' && 'Reject Booking'}
              {actionType === 'reschedule' && 'Propose New Time'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedBooking && (
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <p><strong>Customer:</strong> {selectedBooking.customer_name}</p>
                <p><strong>Service:</strong> {selectedBooking.service_type}</p>
                <p><strong>Requested:</strong> {format(parseISO(selectedBooking.requested_date), 'PPP')} at {selectedBooking.requested_time}</p>
              </div>
            )}

            {actionType === 'accept' && (
              <div className="space-y-2">
                <Label>Notes for customer (optional)</Label>
                <Textarea
                  placeholder="Any additional notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            )}

            {actionType === 'reject' && (
              <div className="space-y-2">
                <Label>Reason for rejection *</Label>
                <Textarea
                  placeholder="Please provide a reason..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
            )}

            {actionType === 'reschedule' && (
              <>
                <div className="space-y-2">
                  <Label>Proposed New Date</Label>
                  <Calendar
                    mode="single"
                    selected={rescheduleDate}
                    onSelect={setRescheduleDate}
                    disabled={(date) => date < new Date()}
                    className="rounded-md border"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Proposed New Time</Label>
                  <Select value={rescheduleTime} onValueChange={setRescheduleTime}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select time" />
                    </SelectTrigger>
                    <SelectContent>
                      {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((time) => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Message to customer</Label>
                  <Textarea
                    placeholder="Explain why you're proposing a new time..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button
              onClick={handleAction}
              variant={actionType === 'reject' ? 'destructive' : 'default'}
              disabled={actionType === 'reject' && !rejectionReason}
            >
              {actionType === 'accept' && 'Confirm Booking'}
              {actionType === 'reject' && 'Reject Booking'}
              {actionType === 'reschedule' && 'Send Proposal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

interface BookingCardProps {
  booking: Booking;
  onAccept?: () => void;
  onReject?: () => void;
  onReschedule?: () => void;
  showActions?: boolean;
}

const BookingCard = ({ booking, onAccept, onReject, onReschedule, showActions }: BookingCardProps) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-4 w-4" />
              {booking.customer_name}
            </CardTitle>
            <CardDescription className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {booking.customer_email}
              </span>
              {booking.customer_phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {booking.customer_phone}
                </span>
              )}
            </CardDescription>
          </div>
          <Badge className={statusColors[booking.status] || ''}>
            {booking.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CalendarIcon className="h-4 w-4" />
              Date
            </div>
            <p className="font-medium">{format(parseISO(booking.requested_date), 'PPP')}</p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              Time
            </div>
            <p className="font-medium">{booking.requested_time} ({booking.duration_minutes} min)</p>
          </div>
        </div>

        {booking.service_type && (
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Service Type</p>
            <Badge variant="secondary">{booking.service_type}</Badge>
          </div>
        )}

        {booking.service_description && (
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Description</p>
            <p className="text-sm">{booking.service_description}</p>
          </div>
        )}

        {booking.proposed_new_date && (
          <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-lg space-y-1">
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Proposed New Time</p>
            <p className="text-sm">{format(parseISO(booking.proposed_new_date), 'PPP')} at {booking.proposed_new_time}</p>
          </div>
        )}

        {showActions && (
          <div className="flex gap-2 pt-2">
            <Button size="sm" onClick={onAccept}>
              <Check className="h-4 w-4 mr-1" />
              Accept
            </Button>
            <Button size="sm" variant="outline" onClick={onReschedule}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Reschedule
            </Button>
            <Button size="sm" variant="destructive" onClick={onReject}>
              <X className="h-4 w-4 mr-1" />
              Reject
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BookingManagement;
