import { supabase } from "@/integrations/supabase/client";

export type PricingMap = Record<string, Record<string, number>>;

let cache: PricingMap | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function loadPricing(): Promise<PricingMap> {
  const now = Date.now();
  if (cache && now - cacheTimestamp < CACHE_TTL_MS) return cache;

  const { data } = await supabase
    .from("pricing_rules")
    .select("service_type,key,amount,is_active")
    .eq("is_active", true);

  const map: PricingMap = {};
  (data ?? []).forEach((r: any) => {
    map[r.service_type] ??= {};
    map[r.service_type][r.key] = Number(r.amount);
  });
  cache = map;
  cacheTimestamp = now;
  return map;
}

/** Call this after admin updates pricing rules to force a fresh fetch */
export function invalidatePricingCache() {
  cache = null;
  cacheTimestamp = 0;
}

export function priceCleaning(p: PricingMap, opts: {
  bedrooms: number; bathrooms: number; laundry?: boolean;
  ironing?: boolean; dishes?: boolean; deepClean?: boolean; supplies?: boolean;
}) {
  const r = p.cleaning ?? {};
  let total = (r.base ?? 0)
    + (r.per_bedroom ?? 0) * opts.bedrooms
    + (r.per_bathroom ?? 0) * opts.bathrooms;
  if (opts.laundry) total += r.laundry ?? 0;
  if (opts.ironing) total += r.ironing ?? 0;
  if (opts.dishes) total += r.dishes ?? 0;
  if (opts.deepClean) total += r.deep_clean ?? 0;
  if (opts.supplies) total += r.supplies ?? 0;
  return total;
}

export function priceGardening(p: PricingMap, opts: {
  size: "small" | "medium" | "large";
  grassCutting?: boolean; hedge?: boolean; wasteRemoval?: boolean;
}) {
  const r = p.gardening ?? {};
  let total = (r.base ?? 0) + (r[opts.size] ?? 0);
  if (opts.grassCutting) total += r.grass_cutting ?? 0;
  if (opts.hedge) total += r.hedge_trimming ?? 0;
  if (opts.wasteRemoval) total += r.waste_removal ?? 0;
  return total;
}

export function priceHandyman(p: PricingMap, opts: {
  hours: number; urgent?: boolean;
}) {
  const r = p.handyman ?? {};
  let total = (r.base ?? 0) + (r.per_hour ?? 0) * Math.max(0, opts.hours - 1);
  if (opts.urgent) total += r.urgent ?? 0;
  return total;
}

export const fmtZAR = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(n);
