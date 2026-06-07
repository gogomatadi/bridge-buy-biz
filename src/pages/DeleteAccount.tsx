import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const DeleteAccount = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", reason: "" });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setForm((f) => ({ ...f, email: data.user!.email! }));
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm) return;
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("support_requests").insert({
      user_id: userData.user?.id ?? null,
      name: form.name,
      email: form.email,
      subject: "Account / Data Deletion Request",
      message: form.reason || "User requested account and data deletion.",
      request_type: "delete_account",
    });
    setLoading(false);
    if (error) {
      toast({ title: "Could not submit", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: "Request received",
      description: "We will process your deletion request within 30 days and email you for confirmation.",
    });
    setForm({ name: "", email: form.email, reason: "" });
    setConfirm(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-2xl">
        <h1 className="text-3xl font-bold mb-2">Delete Account &amp; Data</h1>
        <p className="text-muted-foreground mb-6">
          Request deletion of your SupplyLink account and personal data under POPIA.
        </p>

        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>This action is permanent</AlertTitle>
          <AlertDescription>
            Once processed, your profile, bookings, messages and listings will be removed. Some
            records (e.g. invoices) may be retained where required by South African law.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Submit a deletion request</CardTitle>
            <CardDescription>We will verify your identity by email before deleting anything.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="email">Account email</Label>
                <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="reason">Reason (optional)</Label>
                <Textarea id="reason" rows={4} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
              </div>
              <label className="flex items-start gap-2 text-sm">
                <Checkbox checked={confirm} onCheckedChange={(v) => setConfirm(!!v)} className="mt-0.5" />
                <span>
                  I understand this will permanently delete my account and the data associated with it.
                </span>
              </label>
              <Button type="submit" variant="destructive" disabled={!confirm || loading} className="w-full">
                {loading ? "Submitting..." : "Request account deletion"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default DeleteAccount;
