import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { fmtZAR } from "@/lib/pricing";
import { CheckCircle2 } from "lucide-react";

export default function BookingConfirmation() {
  const { id } = useParams();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // Authenticated: fetch normally (RLS will allow if customer_user_id matches)
        const { data } = await supabase
          .from("service_bookings")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        setBooking(data);
        setLoading(false);
        return;
      }

      // Anon user: only show if this booking was created in this browser session
      const lastId = sessionStorage.getItem("last_booking_id");
      if (lastId === id) {
        const { data } = await supabase
          .from("service_bookings")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        setBooking(data);
      }
      setLoading(false);
    })();
  }, [id]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        {loading ? (
          <p>Loading...</p>
        ) : !booking ? (
          <Card><CardContent className="p-8 text-center">Booking not found.</CardContent></Card>
        ) : (
          <Card>
            <CardHeader className="text-center">
              <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-2" />
              <CardTitle>Booking received</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><div className="text-muted-foreground">Service</div><div className="font-medium capitalize">{booking.service_type}</div></div>
                <div><div className="text-muted-foreground">Status</div><div className="font-medium capitalize">{booking.status.replace(/_/g, " ")}</div></div>
                <div><div className="text-muted-foreground">Date</div><div className="font-medium">{booking.scheduled_date} at {booking.scheduled_time}</div></div>
                <div><div className="text-muted-foreground">Recurrence</div><div className="font-medium capitalize">{booking.recurrence.replace("_", " ")}</div></div>
                <div className="col-span-2"><div className="text-muted-foreground">Address</div><div className="font-medium">{booking.street_address}, {booking.city}, {booking.state_province}</div></div>
                <div className="col-span-2"><div className="text-muted-foreground">Estimate</div><div className="text-2xl font-bold text-primary">{fmtZAR(Number(booking.price_estimate))}</div></div>
              </div>
              <p className="text-sm text-muted-foreground">
                We're matching you with a verified provider. You'll receive an email and notification shortly to confirm and check out.
              </p>
              <div className="flex gap-2">
                <Button asChild className="flex-1"><Link to="/book">Book another service</Link></Button>
                <Button asChild variant="outline" className="flex-1"><Link to="/">Back to home</Link></Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      <Footer />
    </div>
  );
}
