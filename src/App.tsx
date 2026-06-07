import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import SupplierDetail from "./pages/SupplierDetail";
import SupplierDashboard from "./pages/SupplierDashboard";
import BusinessDashboard from "./pages/BusinessDashboard";
import SubscriptionManagement from "./pages/SubscriptionManagement";
import Pricing from "./pages/Pricing";
import PromotionManagement from "./pages/PromotionManagement";
import BulkOrder from "./pages/BulkOrder";
import InvoicesPage from "./pages/InvoicesPage";
import RevenueAnalytics from "./pages/RevenueAnalytics";
import BillingPortal from "./pages/BillingPortal";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentFailed from "./pages/PaymentFailed";
import Profile from "./pages/Profile";
import PaymentMethods from "./pages/PaymentMethods";
import NotFound from "./pages/NotFound";
import Providers from "./pages/Providers";
import ProviderDetail from "./pages/ProviderDetail";
import ProfileManagement from "./pages/ProfileManagement";
import ProviderDashboard from "./pages/ProviderDashboard";
import { useAutoSeedData } from "./hooks/useAutoSeedData";
import { ProtectedRoute } from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import BookHomeServices from "./pages/BookHomeServices";
import BookCleaner from "./pages/BookCleaner";
import BookGardener from "./pages/BookGardener";
import BookHandyman from "./pages/BookHandyman";
import BookingConfirmation from "./pages/BookingConfirmation";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Terms from "./pages/Terms";
import ContactSupport from "./pages/ContactSupport";
import DeleteAccount from "./pages/DeleteAccount";

const queryClient = new QueryClient();

const AppContent = () => {
  useAutoSeedData();

  
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/suppliers" element={<Dashboard />} />
        <Route path="/providers" element={<Providers />} />
        <Route path="/supplier/:id" element={<SupplierDetail />} />
        <Route path="/provider/:id" element={<ProviderDetail />} />
        <Route 
          path="/profile-management" 
          element={
            <ProtectedRoute>
              <ProfileManagement />
            </ProtectedRoute>
          } 
        />
        <Route
          path="/supplier-dashboard" 
          element={
            <ProtectedRoute requireProfile="supplier">
              <SupplierDashboard />
            </ProtectedRoute>
          } 
        />
        <Route
          path="/provider-dashboard" 
          element={
            <ProtectedRoute requireProfile="service_provider">
              <ProviderDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/business-dashboard" 
          element={
            <ProtectedRoute requireProfile="business">
              <BusinessDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/subscription" 
          element={
            <ProtectedRoute requireProfile="supplier">
              <SubscriptionManagement />
            </ProtectedRoute>
          } 
        />
        <Route path="/pricing" element={<Pricing />} />
        <Route 
          path="/promotions" 
          element={
            <ProtectedRoute requireProfile="supplier">
              <PromotionManagement />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/bulk-order" 
          element={
            <ProtectedRoute requireProfile="business">
              <BulkOrder />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/invoices" 
          element={
            <ProtectedRoute>
              <InvoicesPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/revenue-analytics" 
          element={
            <ProtectedRoute>
              <RevenueAnalytics />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/billing" 
          element={
            <ProtectedRoute>
              <BillingPortal />
            </ProtectedRoute>
          } 
        />
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/failed" element={<PaymentFailed />} />
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/payment-methods" 
          element={
            <ProtectedRoute>
              <PaymentMethods />
            </ProtectedRoute>
          } 
        />
        <Route path="/admin" element={<ProtectedRoute requireRole="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/book" element={<BookHomeServices />} />
        <Route path="/book/cleaner" element={<BookCleaner />} />
        <Route path="/book/gardener" element={<BookGardener />} />
        <Route path="/book/handyman" element={<BookHandyman />} />
        <Route path="/booking-confirmation/:id" element={<BookingConfirmation />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<ContactSupport />} />
        <Route path="/delete-account" element={<DeleteAccount />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AppContent />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
