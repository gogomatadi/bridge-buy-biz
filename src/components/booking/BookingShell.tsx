import { ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { fmtZAR } from "@/lib/pricing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

type Recurrence = "once_off" | "weekly" | "biweekly";

const SA_PROVINCES = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
];

export interface BookingShellProps {
  title: string;
  subtitle: string;
  serviceType: "cleaning" | "gardening" | "handyman";
  estimate: number;
  serviceDetails: Record<string, any>;
  optionsPanel: ReactNode;
  defaultDurationMinutes?: number;
}

export function BookingShell({
  title, subtitle, serviceType, estimate, serviceDetails, optionsPanel,
  defaultDurationMinutes = 120,
}: BookingShellProps) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [postal, setPostal] = useState("");
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("09:00");
  const [recurrence, setRecurrence] = useState<Recurrence>("once_off");
  const [notes, setNotes] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return toast.error("Please pick a date");
    if (!name || !email || !street || !city || !province) {
      return toast.error("Please complete your details and address");
    }
    setSubmitting(true);
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("service_bookings").insert({
      customer_user_id: u.user?.id ?? null,
      customer_name: name,
      customer_email: email,
      customer_phone: phone || null,
      service_type: serviceType,
      status: "pending_payment",
      service_details: serviceDetails,
      street_address: street,
      city,
      state_province: province,
      postal_code: postal || null,
      scheduled_date: format(date, "yyyy-MM-dd"),
      scheduled_time: time,
      duration_minutes: defaultDurationMinutes,
      recurrence,
      price_estimate: estimate,
      notes: notes || null,
    }).select("id").single();
    setSubmitting(false);
    if (error) return toast.error(error.message);
    // Store booking ID in sessionStorage so anon users can view their confirmation
    sessionStorage.setItem("last_booking_id", data.id);
    toast.success("Booking created! We'll match you with a provider.");
    navigate(`/booking-confirmation/${data.id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>

        <form onSubmit={submit} className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle>Service details</CardTitle></CardHeader>
              <CardContent>{optionsPanel}</CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Where & when</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Street address</Label><Input value={street} onChange={e => setStreet(e.target.value)} required /></div>
                  <div><Label>City</Label><Input value={city} onChange={e => setCity(e.target.value)} required /></div>
                  <div>
                    <Label>Province</Label>
                    <Select value={province} onValueChange={setProvince} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select province" />
                      </SelectTrigger>
                      <SelectContent>
                        {SA_PROVINCES.map(p => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Postal code</Label><Input value={postal} onChange={e => setPostal(e.target.value)} /></div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <Label>Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button type="button" variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={date} onSelect={setDate} initialFocus disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))} className={cn("p-3 pointer-events-auto")} />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div><Label>Time</Label><Input type="time" value={time} onChange={e => setTime(e.target.value)} required /></div>
                </div>
                <div>
                  <Label>How often?</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(["once_off","weekly","biweekly"] as Recurrence[]).map(r => (
                      <Button key={r} type="button" variant={recurrence === r ? "default" : "outline"} size="sm" onClick={() => setRecurrence(r)}>
                        {r === "once_off" ? "Once-off" : r === "weekly" ? "Weekly" : "Bi-weekly"}
                      </Button>
                    ))}
                  </div>
                </div>
                <div><Label>Notes for provider (optional)</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} /></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Your details</CardTitle></CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-3">
                <div><Label>Full name</Label><Input value={name} onChange={e => setName(e.target.value)} required /></div>
                <div><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
                <div className="sm:col-span-2"><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+27..." /></div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="lg:sticky lg:top-4">
              <CardHeader><CardTitle>Price estimate</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="text-4xl font-bold text-primary">{fmtZAR(estimate)}</div>
                <p className="text-sm text-muted-foreground">
                  Final price confirmed by your provider before the job starts. Includes platform service fee.
                </p>
                <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                  {submitting ? "Booking..." : "Confirm booking"}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  No payment taken yet — we'll send checkout once a provider is matched.
                </p>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
      <Footer />
    </div>
  );
}
