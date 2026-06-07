import { useEffect, useMemo, useState } from "react";
import { BookingShell } from "@/components/booking/BookingShell";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { loadPricing, priceGardening, PricingMap } from "@/lib/pricing";

type Size = "small" | "medium" | "large";

export default function BookGardener() {
  const [pricing, setPricing] = useState<PricingMap>({});
  const [size, setSize] = useState<Size>("medium");
  const [grassCutting, setGrass] = useState(true);
  const [hedge, setHedge] = useState(false);
  const [wasteRemoval, setWaste] = useState(false);

  useEffect(() => { loadPricing().then(setPricing); }, []);

  const estimate = useMemo(
    () => priceGardening(pricing, { size, grassCutting, hedge, wasteRemoval }),
    [pricing, size, grassCutting, hedge, wasteRemoval]
  );

  return (
    <BookingShell
      title="Book a Gardener"
      subtitle="Lawn, hedges, cleanup — vetted gardeners near you."
      serviceType="gardening"
      estimate={estimate}
      defaultDurationMinutes={size === "small" ? 90 : size === "medium" ? 150 : 240}
      serviceDetails={{ size, grassCutting, hedge, wasteRemoval }}
      optionsPanel={
        <div className="space-y-4">
          <div>
            <Label>Garden size</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {(["small","medium","large"] as Size[]).map(s => (
                <Button key={s} type="button" variant={size === s ? "default" : "outline"} size="sm" onClick={() => setSize(s)}>
                  {s[0].toUpperCase() + s.slice(1)}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <Label>Services</Label>
            <div className="grid sm:grid-cols-2 gap-2 mt-2">
              {[
                { id: "grass", label: "Grass cutting", v: grassCutting, set: setGrass },
                { id: "hedge", label: "Hedge trimming", v: hedge, set: setHedge },
                { id: "waste", label: "Waste removal", v: wasteRemoval, set: setWaste },
              ].map(x => (
                <label key={x.id} className="flex items-center gap-2 p-3 border rounded-md cursor-pointer hover:bg-muted">
                  <Checkbox checked={x.v} onCheckedChange={(c) => x.set(!!c)} />
                  <span>{x.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      }
    />
  );
}
