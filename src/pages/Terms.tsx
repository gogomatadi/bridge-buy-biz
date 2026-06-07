import Header from "@/components/Header";
import Footer from "@/components/Footer";

const Terms = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="container mx-auto px-4 py-10 max-w-3xl prose prose-slate dark:prose-invert">
      <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
      <p className="text-muted-foreground mb-6">Last updated: June 7, 2026</p>

      <h2 className="text-xl font-semibold mt-6">1. Acceptance</h2>
      <p>By using SupplyLink you agree to these terms. If you do not agree, please do not use the platform.</p>

      <h2 className="text-xl font-semibold mt-6">2. The service</h2>
      <p>SupplyLink is an online marketplace that connects customers with independent home-service providers and suppliers in South Africa. We are not the employer of any provider and we do not perform the services ourselves.</p>

      <h2 className="text-xl font-semibold mt-6">3. Accounts and verification</h2>
      <p>You must provide accurate information when registering. Service providers and suppliers must complete verification (ID, proof of address, and where relevant business registration) before being listed publicly.</p>

      <h2 className="text-xl font-semibold mt-6">4. Bookings and payments</h2>
      <p>Prices for home services are calculated from your selections and confirmed before payment. Payment is processed via our payment partners. Cancellations, refunds and no-shows are governed by the booking policy shown at checkout.</p>

      <h2 className="text-xl font-semibold mt-6">5. Conduct</h2>
      <p>You agree not to misuse the platform, post false reviews, harass other users, or circumvent the platform to avoid fees.</p>

      <h2 className="text-xl font-semibold mt-6">6. Liability</h2>
      <p>To the extent permitted by law, SupplyLink is not liable for the acts or omissions of providers or customers. We provide the platform on an "as is" basis.</p>

      <h2 className="text-xl font-semibold mt-6">7. Termination</h2>
      <p>We may suspend or remove accounts that breach these terms or our policies.</p>

      <h2 className="text-xl font-semibold mt-6">8. Governing law</h2>
      <p>These terms are governed by the laws of the Republic of South Africa.</p>

      <h2 className="text-xl font-semibold mt-6">9. Contact</h2>
      <p>Questions: <a href="/contact" className="text-primary underline">Contact Support</a>.</p>
    </main>
    <Footer />
  </div>
);

export default Terms;
