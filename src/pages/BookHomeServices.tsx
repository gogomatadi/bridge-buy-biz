import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Leaf, Wrench, ShieldCheck, Clock, Star } from "lucide-react";

const services = [
  { to: "/book/cleaner", title: "Book a Cleaner", desc: "Home & deep cleans from R280", icon: Sparkles, color: "bg-primary/10 text-primary" },
  { to: "/book/gardener", title: "Book a Gardener", desc: "Lawn, hedges & cleanup", icon: Leaf, color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { to: "/book/handyman", title: "Book a Handyman", desc: "Plumbing, electrical, repairs", icon: Wrench, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
];

const benefits = [
  { icon: ShieldCheck, title: "Vetted & verified", desc: "ID-checked, document-verified providers." },
  { icon: Clock, title: "Book in 60 seconds", desc: "Instant price estimate, no callbacks." },
  { icon: Star, title: "Rated by customers", desc: "Only top-reviewed providers reach you." },
];

export default function BookHomeServices() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="bg-gradient-to-r from-primary to-primary-hover text-hero-text">
        <div className="container mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold">Trusted home services, on demand</h1>
          <p className="opacity-90 max-w-2xl mx-auto">Cleaning, gardening and handyman services across South Africa — vetted providers, transparent ZAR pricing.</p>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          {services.map(s => (
            <Link key={s.to} to={s.to}>
              <Card className="hover:shadow-lg transition group h-full">
                <CardContent className="p-6 space-y-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${s.color}`}>
                    <s.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="text-muted-foreground">{s.desc}</p>
                  <span className="text-primary font-medium group-hover:underline">Get a price →</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-12">
          {benefits.map(b => (
            <div key={b.title} className="text-center space-y-2">
              <b.icon className="h-8 w-8 mx-auto text-primary" />
              <h4 className="font-semibold">{b.title}</h4>
              <p className="text-sm text-muted-foreground">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  );
}
