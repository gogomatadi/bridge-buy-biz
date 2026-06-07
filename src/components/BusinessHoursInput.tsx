import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Clock } from 'lucide-react';

export interface DayHours {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface BusinessHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

export const defaultBusinessHours: BusinessHours = {
  monday: { isOpen: true, openTime: '08:00', closeTime: '17:00' },
  tuesday: { isOpen: true, openTime: '08:00', closeTime: '17:00' },
  wednesday: { isOpen: true, openTime: '08:00', closeTime: '17:00' },
  thursday: { isOpen: true, openTime: '08:00', closeTime: '17:00' },
  friday: { isOpen: true, openTime: '08:00', closeTime: '17:00' },
  saturday: { isOpen: false, openTime: '09:00', closeTime: '13:00' },
  sunday: { isOpen: false, openTime: '09:00', closeTime: '13:00' },
};

const timeOptions = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'
];

const dayNames: (keyof BusinessHours)[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
];

const dayLabels: Record<keyof BusinessHours, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

interface BusinessHoursInputProps {
  value: BusinessHours;
  onChange: (hours: BusinessHours) => void;
  compact?: boolean;
}

const BusinessHoursInput: React.FC<BusinessHoursInputProps> = ({ value, onChange, compact = false }) => {
  const updateDay = (day: keyof BusinessHours, updates: Partial<DayHours>) => {
    onChange({
      ...value,
      [day]: { ...value[day], ...updates },
    });
  };

  const applyToAll = (day: keyof BusinessHours) => {
    const source = value[day];
    const updated: BusinessHours = { ...value };
    dayNames.forEach(d => {
      updated[d] = { ...source };
    });
    onChange(updated);
  };

  if (compact) {
    return (
      <div className="space-y-3">
        {dayNames.map((day) => (
          <div key={day} className="flex items-center gap-3">
            <div className="w-24 text-sm font-medium">{dayLabels[day]}</div>
            <Switch
              checked={value[day].isOpen}
              onCheckedChange={(checked) => updateDay(day, { isOpen: checked })}
            />
            {value[day].isOpen && (
              <div className="flex items-center gap-2">
                <Select
                  value={value[day].openTime}
                  onValueChange={(v) => updateDay(day, { openTime: v })}
                >
                  <SelectTrigger className="w-24 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-sm text-muted-foreground">to</span>
                <Select
                  value={value[day].closeTime}
                  onValueChange={(v) => updateDay(day, { closeTime: v })}
                >
                  <SelectTrigger className="w-24 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {!value[day].isOpen && (
              <span className="text-sm text-muted-foreground">Closed</span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Business Hours
        </CardTitle>
        <CardDescription>
          Set your operating hours. Customers won't be able to book outside these hours.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {dayNames.map((day) => (
          <div key={day} className="flex items-center gap-4 py-2 border-b last:border-0">
            <div className="w-28 font-medium">{dayLabels[day]}</div>
            <div className="flex items-center gap-2">
              <Switch
                id={`${day}-open`}
                checked={value[day].isOpen}
                onCheckedChange={(checked) => updateDay(day, { isOpen: checked })}
              />
              <Label htmlFor={`${day}-open`} className="text-sm text-muted-foreground">
                {value[day].isOpen ? 'Open' : 'Closed'}
              </Label>
            </div>
            {value[day].isOpen && (
              <div className="flex items-center gap-2 flex-1">
                <Select
                  value={value[day].openTime}
                  onValueChange={(v) => updateDay(day, { openTime: v })}
                >
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-muted-foreground">to</span>
                <Select
                  value={value[day].closeTime}
                  onValueChange={(v) => updateDay(day, { closeTime: v })}
                >
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => applyToAll(day)}
                  className="text-xs text-primary hover:underline ml-2"
                >
                  Apply to all
                </button>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default BusinessHoursInput;
