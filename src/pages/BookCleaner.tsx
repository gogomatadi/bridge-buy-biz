import { useEffect, useMemo, useState } from "react";
import { BookingShell } from "@/components/booking/BookingShell";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { loadPricing, priceCleaning, PricingMap } from "@/lib/pricing";

export default function BookCleaner() {
  const [pricing, setPricing] = useState<PricingMap>({});
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(1);
  const [laundry, setLaundry] = useState(false);
  const [ironing, setIroning] = useState(false);
  const [dishes, setDishes] = useState(false);
  const [deepClean, setDeepClean] = useState(false);
  const [supplies, setSupplies] = useState(false);

  useEffect(() => { loadPricing().then(setPricing); }, []);

  const estimate = useMemo(
    () => priceCleaning(pricing, { bedrooms, bathrooms, laundry, ironing, dishes, deepClean, supplies }),
    [pricing, bedrooms, bathrooms, laundry, ironing, dishes, deepClean, supplies]
  );

  const extras = [
    { id: "laundry", label: "Laundry", v: laundry, set: setLaundry },
    { id: "ironing", label: "Ironing", v: ironing, set: setIroning },
    { id: "dishes", label: "Dishes", v: dishes, set: setDishes },
    { id: "deepClean", label: "Deep clean", v: deepClean, set: setDeepClean },
    { id: "supplies", label: "Bring cleaning supplies", v: supplies, set: setSupplies },
  ];

  return (
    <BookingShell
      title="Book a Cleaner"
      subtitle="Trusted, background-checked home cleaners across South Africa."
      serviceType="cleaning"
      estimate={estimate}
      defaultDurationMinutes={Math.max(120, (bedrooms + bathrooms) * 45)}
      serviceDetails={{ bedrooms, bathrooms, laundry, ironing, dishes, deepClean, supplies }}
      optionsPanel={
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Bedrooms</Label>
              <Input type="number" min={0} max={20} value={bedrooms} onChange={e => setBedrooms(Number(e.target.value))} />
            </div>
            <div>
              <Label>Bathrooms</Label>
              <Input type="number" min={0} max={20} value={bathrooms} onChange={e => setBathrooms(Number(e.target.value))} />
            </div>
          </div>
          <div>
            <Label>Extras</Label>
            <div className="grid sm:grid-cols-2 gap-2 mt-2">
              {extras.map(x => (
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
