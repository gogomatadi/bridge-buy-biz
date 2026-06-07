import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { User, Building2, LayoutDashboard, LogOut, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { NotificationBell } from '@/components/NotificationBell';
import PaymentNotifications from '@/components/PaymentNotifications';
import GlobalSearch from '@/components/GlobalSearch';

const Header = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [isSupplier, setIsSupplier] = useState(false);
  const [isBusiness, setIsBusiness] = useState(false);
  const [isProvider, setIsProvider] = useState(false);
  const [supplierProfileId, setSupplierProfileId] = useState<string | null>(null);
  const [providerProfileId, setProviderProfileId] = useState<string | null>(null);
  const [hasPendingActions, setHasPendingActions] = useState(false);

  useEffect(() => {
    checkUser();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkIfSupplier(session.user.id);
        checkIfBusiness(session.user.id);
        checkIfProvider(session.user.id);
      } else {
        setIsSupplier(false);
        setIsBusiness(false);
        setIsProvider(false);
        setSupplierProfileId(null);
        setProviderProfileId(null);
        setHasPendingActions(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check for pending actions when profile IDs are available
  useEffect(() => {
    if (supplierProfileId || providerProfileId) {
      checkPendingActions();
    }
  }, [supplierProfileId, providerProfileId]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      await checkIfSupplier(user.id);
      await checkIfBusiness(user.id);
      await checkIfProvider(user.id);
    }
  };

  const checkIfSupplier = async (userId: string) => {
    const { data } = await supabase
      .from('supplier_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();
    
    setIsSupplier(!!data);
    setSupplierProfileId(data?.id || null);
  };

  const checkIfBusiness = async (userId: string) => {
    const { data } = await supabase
      .from('business_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();
    
    setIsBusiness(!!data);
  };

  const checkIfProvider = async (userId: string) => {
    const { data } = await supabase
      .from('service_provider_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();
    
    setIsProvider(!!data);
    setProviderProfileId(data?.id || null);
  };

  const checkPendingActions = async () => {
    try {
      let hasPending = false;

      // Check pending bookings for supplier
      if (supplierProfileId) {
        const { data: supplierBookings } = await supabase
          .from('bookings')
          .select('id')
          .eq('provider_id', supplierProfileId)
          .eq('provider_type', 'supplier')
          .eq('status', 'pending')
          .limit(1);
        
        if (supplierBookings && supplierBookings.length > 0) hasPending = true;

        // Check pending quote requests for supplier
        const { data: quoteRequests } = await supabase
          .from('quote_requests')
          .select('id')
          .eq('supplier_id', supplierProfileId)
          .eq('status', 'pending')
          .limit(1);
        
        if (quoteRequests && quoteRequests.length > 0) hasPending = true;
      }

      // Check pending bookings for service provider
      if (providerProfileId) {
        const { data: providerBookings } = await supabase
          .from('bookings')
          .select('id')
          .eq('provider_id', providerProfileId)
          .eq('provider_type', 'service_provider')
          .eq('status', 'pending')
          .limit(1);
        
        if (providerBookings && providerBookings.length > 0) hasPending = true;
      }

      setHasPendingActions(hasPending);
    } catch (error) {
      console.error('Error checking pending actions:', error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsSupplier(false);
    setIsBusiness(false);
    setIsProvider(false);
    toast({
      title: "Signed out",
      description: "You have been successfully signed out.",
    });
    navigate('/');
  };


  return (
    <header className="bg-background border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 shrink-0">
            <Building2 className="h-7 w-7 text-primary" />
            <span className="text-xl sm:text-2xl font-heading font-bold text-primary">SupplyLink</span>
          </Link>

          {/* Search Bar - hidden on small screens */}
          <div className="hidden md:block flex-1 max-w-xl">
            <GlobalSearch />
          </div>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center space-x-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/book">Book Home Services</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/suppliers">Find Suppliers</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/providers">Service on Demand</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/pricing">Pricing</Link>
            </Button>
            {user && (isSupplier || isProvider) && (
              <Button variant="default" size="sm" asChild className="relative">
                <Link to={isSupplier ? '/supplier-dashboard' : '/provider-dashboard'}>
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Dashboard
                  {hasPendingActions && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive"></span>
                    </span>
                  )}
                </Link>
              </Button>
            )}
            {user && <NotificationBell />}
            {user && <PaymentNotifications />}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <User className="h-4 w-4 mr-2" />
                    Account
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {isSupplier && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/supplier-dashboard')} className="font-medium">
                        <LayoutDashboard className="h-4 w-4 mr-2" />My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {isProvider && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/provider-dashboard')} className="font-medium">
                        <LayoutDashboard className="h-4 w-4 mr-2" />My Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {isBusiness && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/business-dashboard')} className="font-medium">
                        <LayoutDashboard className="h-4 w-4 mr-2" />Business Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="h-4 w-4 mr-2" />Account Settings
                  </DropdownMenuItem>
                  {(isSupplier || isProvider) && (
                    <DropdownMenuItem onClick={() => navigate('/profile-management')}>
                      <Building2 className="h-4 w-4 mr-2" />Edit Business Profile
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/payment-methods')}>
                    <Building2 className="h-4 w-4 mr-2" />Payment Methods
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/billing')}>
                    <Building2 className="h-4 w-4 mr-2" />Billing Portal
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/contact')}>
                    <User className="h-4 w-4 mr-2" />Contact Support
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="h-4 w-4 mr-2" />Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link to="/auth"><Button variant="ghost" size="sm"><User className="h-4 w-4 mr-2" />Sign In</Button></Link>
                <Link to="/register"><Button variant="hero" size="sm">Register</Button></Link>
              </>
            )}
          </div>

          {/* Mobile actions */}
          <div className="flex lg:hidden items-center gap-1">
            {user && <NotificationBell />}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[85vw] sm:w-80 overflow-y-auto">
                <div className="flex flex-col gap-1 mt-6">
                  <div className="md:hidden mb-2"><GlobalSearch /></div>
                  <Link to="/book" className="px-3 py-2 rounded-md hover:bg-muted">Book Home Services</Link>
                  <Link to="/suppliers" className="px-3 py-2 rounded-md hover:bg-muted">Find Suppliers</Link>
                  <Link to="/providers" className="px-3 py-2 rounded-md hover:bg-muted">Service on Demand</Link>
                  <Link to="/pricing" className="px-3 py-2 rounded-md hover:bg-muted">Pricing</Link>
                  <Link to="/contact" className="px-3 py-2 rounded-md hover:bg-muted">Contact Support</Link>
                  <div className="border-t my-2" />
                  {user ? (
                    <>
                      {isSupplier && <Link to="/supplier-dashboard" className="px-3 py-2 rounded-md hover:bg-muted font-medium">Supplier Dashboard</Link>}
                      {isProvider && <Link to="/provider-dashboard" className="px-3 py-2 rounded-md hover:bg-muted font-medium">Provider Dashboard</Link>}
                      {isBusiness && <Link to="/business-dashboard" className="px-3 py-2 rounded-md hover:bg-muted font-medium">Business Dashboard</Link>}
                      <Link to="/profile" className="px-3 py-2 rounded-md hover:bg-muted">Account Settings</Link>
                      <Link to="/billing" className="px-3 py-2 rounded-md hover:bg-muted">Billing</Link>
                      <button onClick={handleSignOut} className="text-left px-3 py-2 rounded-md hover:bg-muted text-destructive">Sign Out</button>
                    </>
                  ) : (
                    <>
                      <Link to="/auth" className="px-3 py-2 rounded-md hover:bg-muted">Sign In</Link>
                      <Link to="/register" className="px-3 py-2 rounded-md bg-primary text-primary-foreground text-center">Register</Link>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;