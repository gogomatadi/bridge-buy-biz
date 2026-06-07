import { useEffect, useMemo, useState } from "react";
import { BookingShell } from "@/components/booking/BookingShell";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { loadPricing, priceHandyman, PricingMap } from "@/lib/pricing";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";

const CATEGORIES = [
  "Plumbing", "Electrical", "Carpentry", "Painting",
  "Appliance repair", "Tiling", "Locksmith", "Other",
];

export default function BookHandyman() {
  const [pricing, setPricing] = useState<PricingMap>({});
  const [category, setCategory] = useState("Plumbing");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState(2);
  const [urgent, setUrgent] = useState(false);
  const [photos, setPhotos] = useState<{ path: string; name: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { loadPricing().then(setPricing); }, []);

  const estimate = useMemo(
    () => priceHandyman(pricing, { hours, urgent }),
    [pricing, hours, urgent]
  );

  const handleUpload = async (file: File) => {
    setUploading(true);
    const { data: u } = await supabase.auth.getUser();
    const folder = u.user?.id ?? "guest";
    const path = `${folder}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("profile-images").upload(path, file);
    setUploading(false);
    if (error) return toast.error(error.message);
    setPhotos(p => [...p, { path, name: file.name }]);
  };

  return (
    <BookingShell
      title="Book a Handyman"
      subtitle="Plumbing, electrical, repairs — fast, vetted local handymen."
      serviceType="handyman"
      estimate={estimate}
      defaultDurationMinutes={hours * 60}
      serviceDetails={{ category, description, hours, urgent, photos }}
      optionsPanel={
        <div className="space-y-4">
          <div>
            <Label>Problem category</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {CATEGORIES.map(c => (
                <Button key={c} type="button" variant={category === c ? "default" : "outline"} size="sm" onClick={() => setCategory(c)}>{c}</Button>
              ))}
            </div>
          </div>
          <div>
            <Label>Describe the problem</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder="e.g. Kitchen sink leaking under cabinet..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Estimated hours</Label>
              <Input type="number" min={1} max={12} value={hours} onChange={e => setHours(Number(e.target.value))} />
            </div>
            <label className="flex items-end gap-2 p-3 border rounded-md cursor-pointer hover:bg-muted">
              <Checkbox checked={urgent} onCheckedChange={(c) => setUrgent(!!c)} />
              <span>Urgent (within 24h)</span>
            </label>
          </div>
          <div>
            <Label>Photos (optional)</Label>
            <div className="mt-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 border rounded-md cursor-pointer hover:bg-muted text-sm">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Upload photo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = "";
                }} />
              </label>
              {photos.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {photos.map((p, i) => (
                    <li key={p.path} className="flex items-center justify-between text-sm bg-muted px-3 py-1 rounded">
                      <span className="truncate">{p.name}</span>
                      <button type="button" onClick={() => setPhotos(ps => ps.filter((_, j) => j !== i))}>
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      }
    />
  );
}
