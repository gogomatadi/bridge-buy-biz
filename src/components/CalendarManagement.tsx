import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Calendar as CalendarIcon, Plus, Trash2, Clock, Crown, PartyPopper, User } from 'lucide-react';
import { format, parseISO, isSameDay } from 'date-fns';

interface BlockedSlot {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  block_reason: string | null;
  is_blocked: boolean;
}

interface CalendarManagementProps {
  providerId: string;
  providerType: 'supplier' | 'service_provider';
  isPremium: boolean;
}

const CalendarManagement = ({ providerId, providerType, isPremium }: CalendarManagementProps) => {
  const { toast } = useToast();
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newSlot, setNewSlot] = useState({
    start_time: '09:00',
    end_time: '17:00',
    block_reason: '',
  });

  useEffect(() => {
    if (isPremium) {
      fetchBlockedSlots();
    }
  }, [providerId, isPremium]);

  const fetchBlockedSlots = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('calendar_availability')
      .select('*')
      .eq('provider_id', providerId)
      .eq('provider_type', providerType)
      .order('date', { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load calendar data",
        variant: "destructive",
      });
    } else {
      setBlockedSlots(data || []);
    }
    setIsLoading(false);
  };

  const addBlockedSlot = async () => {
    if (!selectedDate) return;

    try {
      const { error } = await supabase.from('calendar_availability').insert({
        provider_id: providerId,
        provider_type: providerType,
        date: format(selectedDate, 'yyyy-MM-dd'),
        start_time: newSlot.start_time,
        end_time: newSlot.end_time,
        block_reason: newSlot.block_reason || null,
        is_blocked: true,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Time slot blocked successfully",
      });

      fetchBlockedSlots();
      setDialogOpen(false);
      setNewSlot({ start_time: '09:00', end_time: '17:00', block_reason: '' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteBlockedSlot = async (id: string) => {
    try {
      const { error } = await supabase
        .from('calendar_availability')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Time slot unblocked",
      });

      fetchBlockedSlots();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getSlotsForDate = (date: Date) => {
    return blockedSlots.filter(slot => isSameDay(parseISO(slot.date), date));
  };

  const hasBlockedSlots = (date: Date) => {
    return blockedSlots.some(slot => isSameDay(parseISO(slot.date), date));
  };

  const isHolidayBlock = (slot: BlockedSlot) => {
    return slot.block_reason?.startsWith('Public Holiday:');
  };

  const hasHolidayBlock = (date: Date) => {
    return blockedSlots.some(slot => 
      isSameDay(parseISO(slot.date), date) && isHolidayBlock(slot)
    );
  };

  const hasManualBlock = (date: Date) => {
    return blockedSlots.some(slot => 
      isSameDay(parseISO(slot.date), date) && !isHolidayBlock(slot)
    );
  };

  if (!isPremium) {
    return (
      <Card className="border-2 border-primary/20">
        <CardContent className="py-12 text-center">
          <Crown className="h-16 w-16 mx-auto text-primary/50 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Premium Feature</h3>
          <p className="text-muted-foreground mb-4">
            Upgrade to Premium to manage your availability calendar
          </p>
          <Button>
            <Crown className="h-4 w-4 mr-2" />
            Upgrade to Premium
          </Button>
        </CardContent>
      </Card>
    );
  }

  const selectedDateSlots = selectedDate ? getSlotsForDate(selectedDate) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <CalendarIcon className="h-6 w-6" />
          Calendar Management
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your Availability</CardTitle>
            <CardDescription>
              Block out times when you're unavailable
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
              modifiers={{
                holiday: (date) => hasHolidayBlock(date) && !hasManualBlock(date),
                manual: (date) => hasManualBlock(date) && !hasHolidayBlock(date),
                both: (date) => hasHolidayBlock(date) && hasManualBlock(date),
              }}
              modifiersStyles={{
                holiday: { 
                  backgroundColor: 'hsl(280 60% 50% / 0.15)',
                  color: 'hsl(280 60% 40%)',
                },
                manual: { 
                  backgroundColor: 'hsl(var(--destructive) / 0.1)',
                  color: 'hsl(var(--destructive))',
                },
                both: {
                  background: 'linear-gradient(135deg, hsl(280 60% 50% / 0.15) 50%, hsl(var(--destructive) / 0.1) 50%)',
                  color: 'hsl(var(--destructive))',
                },
              }}
            />
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: 'hsl(280 60% 50% / 0.15)', border: '1px solid hsl(280 60% 50% / 0.3)' }} />
                <span>Public Holiday</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-destructive/10 border border-destructive/20" />
                <span>Manual Block</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-primary border border-primary" />
                <span>Selected</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Selected Date Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">
                  {selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : 'Select a date'}
                </CardTitle>
                <CardDescription>
                  {selectedDateSlots.length} blocked time slot{selectedDateSlots.length !== 1 ? 's' : ''}
                </CardDescription>
              </div>
              <Button size="sm" onClick={() => setDialogOpen(true)} disabled={!selectedDate}>
                <Plus className="h-4 w-4 mr-1" />
                Block Time
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <p className="text-center text-muted-foreground py-4">Loading...</p>
            ) : selectedDateSlots.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No blocked times for this date</p>
                <p className="text-sm">Click "Block Time" to add unavailable slots</p>
              </div>
            ) : (
              selectedDateSlots.map((slot) => {
                const isHoliday = isHolidayBlock(slot);
                return (
                  <div
                    key={slot.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      isHoliday ? 'bg-purple-100 dark:bg-purple-900/20' : 'bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isHoliday ? (
                        <PartyPopper className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      ) : (
                        <User className="h-4 w-4 text-muted-foreground" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">
                            {slot.start_time} - {slot.end_time}
                          </p>
                          <Badge 
                            variant={isHoliday ? "secondary" : "outline"} 
                            className={`text-xs ${isHoliday ? 'bg-purple-200 text-purple-700 dark:bg-purple-800 dark:text-purple-200' : ''}`}
                          >
                            {isHoliday ? 'Holiday' : 'Manual'}
                          </Badge>
                        </div>
                        {slot.block_reason && (
                          <p className="text-sm text-muted-foreground">
                            {isHoliday ? slot.block_reason.replace('Public Holiday: ', '') : slot.block_reason}
                          </p>
                        )}
                      </div>
                    </div>
                    {!isHoliday && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteBlockedSlot(slot.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Blocked Time Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Block Time Slot</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-muted p-3 rounded-lg">
              <p className="font-medium">{selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : ''}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Select
                  value={newSlot.start_time}
                  onValueChange={(v) => setNewSlot({ ...newSlot, start_time: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'].map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>End Time</Label>
                <Select
                  value={newSlot.end_time}
                  onValueChange={(v) => setNewSlot({ ...newSlot, end_time: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'].map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Input
                placeholder="e.g., Personal appointment, Holiday..."
                value={newSlot.block_reason}
                onChange={(e) => setNewSlot({ ...newSlot, block_reason: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addBlockedSlot}>Block Time Slot</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CalendarManagement;
