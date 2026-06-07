import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Clock, Save, Crown, CalendarOff, CalendarCheck, RefreshCw } from 'lucide-react';
import BusinessHoursInput, { BusinessHours, defaultBusinessHours } from './BusinessHoursInput';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { format, getYear } from 'date-fns';

interface BusinessHoursManagementProps {
  providerId: string;
  providerType: 'supplier' | 'service_provider';
  isPremium: boolean;
}

// South African Public Holidays
const SOUTH_AFRICAN_HOLIDAYS = [
  { id: 'new_year', name: "New Year's Day", date: '01-01', isStandard: true },
  { id: 'human_rights', name: 'Human Rights Day', date: '03-21', isStandard: false },
  { id: 'good_friday', name: 'Good Friday', date: 'variable', isStandard: false },
  { id: 'family_day', name: 'Family Day', date: 'variable', isStandard: false },
  { id: 'freedom_day', name: 'Freedom Day', date: '04-27', isStandard: false },
  { id: 'workers_day', name: "Workers' Day", date: '05-01', isStandard: false },
  { id: 'youth_day', name: 'Youth Day', date: '06-16', isStandard: false },
  { id: 'womens_day', name: "Women's Day", date: '08-09', isStandard: false },
  { id: 'heritage_day', name: 'Heritage Day', date: '09-24', isStandard: false },
  { id: 'reconciliation', name: 'Day of Reconciliation', date: '12-16', isStandard: false },
  { id: 'christmas', name: 'Christmas Day', date: '12-25', isStandard: true },
  { id: 'goodwill', name: 'Day of Goodwill', date: '12-26', isStandard: false },
];

interface HolidaySettings {
  [holidayId: string]: {
    isClosed: boolean;
    openTime?: string;
    closeTime?: string;
  };
}

interface OperatingHoursData {
  weeklyHours?: BusinessHours;
  holidays?: HolidaySettings;
}

const defaultHolidaySettings: HolidaySettings = SOUTH_AFRICAN_HOLIDAYS.reduce((acc, holiday) => {
  acc[holiday.id] = {
    isClosed: holiday.isStandard, // Standard holidays (Christmas, New Year) closed by default
    openTime: '09:00',
    closeTime: '17:00',
  };
  return acc;
}, {} as HolidaySettings);

const BusinessHoursManagement: React.FC<BusinessHoursManagementProps> = ({
  providerId,
  providerType,
  isPremium,
}) => {
  const { toast } = useToast();
  const [hours, setHours] = useState<BusinessHours>(defaultBusinessHours);
  const [holidaySettings, setHolidaySettings] = useState<HolidaySettings>(defaultHolidaySettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchBusinessHours();
  }, [providerId, providerType]);

  const fetchBusinessHours = async () => {
    setIsLoading(true);
    try {
      const table = providerType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      const { data, error } = await supabase
        .from(table)
        .select('operating_hours')
        .eq('id', providerId)
        .single();

      if (error) throw error;

      if (data?.operating_hours && typeof data.operating_hours === 'object' && !Array.isArray(data.operating_hours)) {
        const operatingHours = data.operating_hours as OperatingHoursData;
        
        // Load weekly hours
        if (operatingHours.weeklyHours && 'monday' in operatingHours.weeklyHours) {
          setHours(operatingHours.weeklyHours as BusinessHours);
        } else if ('monday' in (data.operating_hours as Record<string, unknown>)) {
          // Legacy format - just weekly hours
          setHours(data.operating_hours as unknown as BusinessHours);
        }
        
        // Load holiday settings
        if (operatingHours.holidays) {
          setHolidaySettings(prev => ({
            ...prev,
            ...operatingHours.holidays,
          }));
        }
      }
    } catch (error: any) {
      console.error('Error fetching business hours:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Get the actual date for a holiday in a given year
  const getHolidayDate = (holiday: typeof SOUTH_AFRICAN_HOLIDAYS[0], year: number): string | null => {
    if (holiday.date === 'variable') {
      // For variable holidays like Good Friday and Family Day, we skip them
      // as they require Easter calculation which changes each year
      return null;
    }
    return `${year}-${holiday.date}`;
  };

  // Sync holiday closures with calendar_availability table
  const syncHolidaysToCalendar = async () => {
    const currentYear = getYear(new Date());
    const nextYear = currentYear + 1;
    
    // Get all closed holidays
    const closedHolidays = SOUTH_AFRICAN_HOLIDAYS.filter(
      holiday => holidaySettings[holiday.id]?.isClosed && holiday.date !== 'variable'
    );

    // Delete existing holiday blocks for this provider
    await supabase
      .from('calendar_availability')
      .delete()
      .eq('provider_id', providerId)
      .eq('provider_type', providerType)
      .like('block_reason', 'Public Holiday:%');

    // Create new blocks for each closed holiday (current year and next year)
    const blocksToInsert: any[] = [];
    
    for (const holiday of closedHolidays) {
      for (const year of [currentYear, nextYear]) {
        const dateStr = getHolidayDate(holiday, year);
        if (dateStr) {
          blocksToInsert.push({
            provider_id: providerId,
            provider_type: providerType,
            date: dateStr,
            start_time: '00:00',
            end_time: '23:59',
            block_reason: `Public Holiday: ${holiday.name}`,
            is_blocked: true,
          });
        }
      }
    }

    if (blocksToInsert.length > 0) {
      const { error } = await supabase
        .from('calendar_availability')
        .insert(blocksToInsert);
      
      if (error) {
        console.error('Error syncing holidays to calendar:', error);
        throw error;
      }
    }
  };

  const saveBusinessHours = async () => {
    setIsSaving(true);
    try {
      const table = providerType === 'supplier' ? 'supplier_profiles' : 'service_provider_profiles';
      
      const operatingHoursData: OperatingHoursData = {
        weeklyHours: hours,
        holidays: holidaySettings,
      };
      
      const hoursJson = JSON.parse(JSON.stringify(operatingHoursData));
      const { error } = await supabase
        .from(table)
        .update({ operating_hours: hoursJson })
        .eq('id', providerId);

      if (error) throw error;

      // Sync holiday closures to calendar
      await syncHolidaysToCalendar();

      toast({
        title: "Settings saved",
        description: "Your operating hours and holiday settings have been synced to your calendar.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleHolidayClosed = (holidayId: string) => {
    setHolidaySettings(prev => ({
      ...prev,
      [holidayId]: {
        ...prev[holidayId],
        isClosed: !prev[holidayId]?.isClosed,
      },
    }));
  };

  const updateHolidayTime = (holidayId: string, field: 'openTime' | 'closeTime', value: string) => {
    setHolidaySettings(prev => ({
      ...prev,
      [holidayId]: {
        ...prev[holidayId],
        [field]: value,
      },
    }));
  };

  const closeAllHolidays = () => {
    const allClosed = SOUTH_AFRICAN_HOLIDAYS.reduce((acc, holiday) => {
      acc[holiday.id] = {
        ...holidaySettings[holiday.id],
        isClosed: true,
      };
      return acc;
    }, {} as HolidaySettings);
    setHolidaySettings(allClosed);
  };

  const openAllHolidays = () => {
    const allOpen = SOUTH_AFRICAN_HOLIDAYS.reduce((acc, holiday) => {
      acc[holiday.id] = {
        ...holidaySettings[holiday.id],
        isClosed: false,
      };
      return acc;
    }, {} as HolidaySettings);
    setHolidaySettings(allOpen);
  };

  if (!isPremium) {
    return (
      <Card className="border-2 border-primary/20">
        <CardContent className="py-12 text-center">
          <Crown className="h-16 w-16 mx-auto text-primary/50 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Premium Feature</h3>
          <p className="text-muted-foreground mb-4">
            Upgrade to Premium to manage your business hours and enable customer bookings
          </p>
          <Button>
            <Crown className="h-4 w-4 mr-2" />
            Upgrade to Premium
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Loading business hours...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Clock className="h-6 w-6" />
          Operating Hours
        </h2>
        <Button onClick={saveBusinessHours} disabled={isSaving}>
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save All Changes'}
        </Button>
      </div>

      {/* Weekly Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Weekly Operating Hours</CardTitle>
          <CardDescription>
            Set your regular business hours. Customers won't be able to book appointments outside these times.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BusinessHoursInput value={hours} onChange={setHours} />
        </CardContent>
      </Card>

      {/* Public Holidays */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarOff className="h-5 w-5" />
                South African Public Holidays
              </CardTitle>
              <CardDescription className="mt-1">
                Toggle holidays to close your calendar or set custom operating hours for each holiday.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={closeAllHolidays}>
                <CalendarOff className="h-4 w-4 mr-2" />
                Close All
              </Button>
              <Button variant="outline" size="sm" onClick={openAllHolidays}>
                <CalendarCheck className="h-4 w-4 mr-2" />
                Open All
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {SOUTH_AFRICAN_HOLIDAYS.map((holiday, index) => {
              const settings = holidaySettings[holiday.id] || { isClosed: false, openTime: '09:00', closeTime: '17:00' };
              
              return (
                <div key={holiday.id}>
                  {index > 0 && <Separator className="my-4" />}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Switch
                        id={`holiday-${holiday.id}`}
                        checked={!settings.isClosed}
                        onCheckedChange={() => toggleHolidayClosed(holiday.id)}
                      />
                      <div>
                        <Label 
                          htmlFor={`holiday-${holiday.id}`} 
                          className="text-sm font-medium cursor-pointer"
                        >
                          {holiday.name}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {holiday.date === 'variable' ? 'Date varies each year' : holiday.date}
                        </p>
                      </div>
                      {holiday.isStandard && (
                        <Badge variant="secondary" className="text-xs">Standard</Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {settings.isClosed ? (
                        <Badge variant="destructive" className="text-xs">
                          <CalendarOff className="h-3 w-3 mr-1" />
                          Closed
                        </Badge>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <Input
                              type="time"
                              value={settings.openTime || '09:00'}
                              onChange={(e) => updateHolidayTime(holiday.id, 'openTime', e.target.value)}
                              className="w-28 h-8 text-sm"
                            />
                            <span className="text-muted-foreground text-sm">to</span>
                            <Input
                              type="time"
                              value={settings.closeTime || '17:00'}
                              onChange={(e) => updateHolidayTime(holiday.id, 'closeTime', e.target.value)}
                              className="w-28 h-8 text-sm"
                            />
                          </div>
                          <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                            <CalendarCheck className="h-3 w-3 mr-1" />
                            Operating
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BusinessHoursManagement;