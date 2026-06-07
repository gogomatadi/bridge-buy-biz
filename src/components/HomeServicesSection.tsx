import { Link } from "react-router-dom";
import { Sparkles, Leaf, Wrench, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const tiles = [
  { to: "/book/cleaner", title: "Book a Cleaner", desc: "From R280 • Home cleans, laundry, deep cleans", icon: Sparkles, color: "bg-primary/10 text-primary" },
  { to: "/book/gardener", title: "Book a Gardener", desc: "Lawn, hedge, waste removal", icon: Leaf, color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { to: "/book/handyman", title: "Book a Handyman", desc: "Plumbing, electrical, repairs", icon: Wrench, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
];

export default function HomeServicesSection() {
  return (
    <section className="container mx-auto px-4 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
        <div>
          <h2 className="text-3xl font-bold">Book Home Services</h2>
          <p className="text-muted-foreground">Vetted local providers — transparent ZAR pricing, no callbacks.</p>
        </div>
        <Button asChild variant="outline"><Link to="/book">See all <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {tiles.map(t => (
          <Link key={t.to} to={t.to}>
            <Card className="hover:shadow-lg transition group h-full">
              <CardContent className="p-6 space-y-3">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${t.color}`}>
                  <t.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-semibold">{t.title}</h3>
                <p className="text-muted-foreground text-sm">{t.desc}</p>
                <span className="text-primary font-medium group-hover:underline inline-flex items-center">Get a price <ArrowRight className="ml-1 h-4 w-4" /></span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
