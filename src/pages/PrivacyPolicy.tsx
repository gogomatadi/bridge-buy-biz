import Header from "@/components/Header";
import Footer from "@/components/Footer";

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="container mx-auto px-4 py-10 max-w-3xl prose prose-slate dark:prose-invert">
      <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
      <p className="text-muted-foreground mb-6">Last updated: June 7, 2026</p>

      <h2 className="text-xl font-semibold mt-6">1. Who we are</h2>
      <p>SupplyLink ("we", "us") operates a South African marketplace connecting customers with home-service providers and suppliers. This policy explains how we handle your personal information in line with the Protection of Personal Information Act (POPIA).</p>

      <h2 className="text-xl font-semibold mt-6">2. Information we collect</h2>
      <ul className="list-disc pl-6">
        <li>Account details: name, email, phone number, password (hashed).</li>
        <li>Profile and business details you provide (address, services, hours, photos, ID/registration documents for verification).</li>
        <li>Booking, message, quote, payment and review activity on the platform.</li>
        <li>Approximate location when you allow it, used to match nearby providers.</li>
        <li>Technical data: device, browser, IP address, cookies.</li>
      </ul>

      <h2 className="text-xl font-semibold mt-6">3. How we use your information</h2>
      <ul className="list-disc pl-6">
        <li>To create and manage your account and verify providers.</li>
        <li>To match bookings and quotes between customers and providers.</li>
        <li>To process payments via our payment partners (e.g. Paystack).</li>
        <li>To send transactional emails, SMS and WhatsApp messages.</li>
        <li>To prevent fraud, abuse, and comply with legal obligations.</li>
      </ul>

      <h2 className="text-xl font-semibold mt-6">4. Sharing</h2>
      <p>We share only what is necessary with the other party in a booking or quote, and with service providers we use (hosting, payments, messaging, mapping). We do not sell your personal information.</p>

      <h2 className="text-xl font-semibold mt-6">5. Your rights</h2>
      <p>You can access, correct, or delete your account at any time from your Account Settings, or by submitting a request on our <a href="/delete-account" className="text-primary underline">Delete Account &amp; Data</a> page. You may also contact us at any time.</p>

      <h2 className="text-xl font-semibold mt-6">6. Retention</h2>
      <p>We keep your data while your account is active and for a reasonable period afterwards to meet legal, tax and fraud-prevention obligations.</p>

      <h2 className="text-xl font-semibold mt-6">7. Contact</h2>
      <p>Questions about this policy: <a href="/contact" className="text-primary underline">Contact Support</a>.</p>
    </main>
    <Footer />
  </div>
);

export default PrivacyPolicy;
