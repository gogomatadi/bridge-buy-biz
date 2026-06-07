import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Building2, Heart, ShoppingCart, MessageSquare, Bell } from 'lucide-react';

const BusinessDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [businessProfile, setBusinessProfile] = useState<any>(null);
  const [savedSuppliers, setSavedSuppliers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      await loadBusinessProfile(user.id);
    }
  };

  const loadBusinessProfile = async (userId: string) => {
    try {
      const { data: profile, error } = await supabase
        .from('business_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          toast({
            title: "No business profile found",
            description: "Please complete your business registration first.",
            variant: "destructive",
          });
          navigate('/register');
          return;
        }
        throw error;
      }

      setBusinessProfile(profile);
      await loadDashboardData(profile.id);
    } catch (error: any) {
      console.error('Error loading profile:', error);
      toast({
        title: "Error loading profile",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async (businessId: string) => {
    const [savedRes, ordersRes, quotesRes, notifsRes] = await Promise.all([
      supabase
        .from('saved_suppliers')
        .select('*, supplier_profiles(*)')
        .eq('business_id', businessId),
      supabase
        .from('orders')
        .select('*, supplier_profiles(company_name)')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false }),
      supabase
        .from('quote_requests')
        .select('*, supplier_profiles(company_name)')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', businessProfile?.user_id)
        .order('created_at', { ascending: false })
        .limit(10)
    ]);

    if (savedRes.data) setSavedSuppliers(savedRes.data);
    if (ordersRes.data) setOrders(ordersRes.data);
    if (quotesRes.data) setQuotes(quotesRes.data);
    if (notifsRes.data) setNotifications(notifsRes.data);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500',
      confirmed: 'bg-blue-500',
      completed: 'bg-green-500',
      cancelled: 'bg-red-500',
      responded: 'bg-green-500',
    };
    return colors[status] || 'bg-gray-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
                <Building2 className="h-8 w-8" />
                {businessProfile?.business_name}
              </h1>
              <p className="text-muted-foreground">
                {businessProfile?.business_type} - {businessProfile?.city}, {businessProfile?.state_province}
              </p>
            </div>
            <Badge variant={businessProfile?.verification_status === 'verified' ? 'default' : 'secondary'}>
              {businessProfile?.verification_status}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Heart className="h-4 w-4" />
                Saved Suppliers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{savedSuppliers.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Quote Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{quotes.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" />
                Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orders.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Notifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {notifications.filter(n => !n.is_read).length}
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="quotes" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="quotes">Quote Requests</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="saved">Saved Suppliers</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="quotes" className="space-y-4">
            {quotes.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  No quote requests yet. Start by browsing suppliers!
                  <div className="mt-4">
                    <Button onClick={() => navigate('/suppliers')}>Browse Suppliers</Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              quotes.map((quote) => (
                <Card key={quote.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        {quote.supplier_profiles?.company_name}
                      </CardTitle>
                      <Badge className={getStatusColor(quote.status)}>
                        {quote.status}
                      </Badge>
                    </div>
                    <CardDescription>
                      {new Date(quote.created_at).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm mb-2">{quote.message}</p>
                    {quote.product_categories && (
                      <div className="flex gap-2 flex-wrap">
                        {quote.product_categories.map((cat: string, idx: number) => (
                          <Badge key={idx} variant="outline">{cat}</Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            {orders.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  No orders yet.
                </CardContent>
              </Card>
            ) : (
              orders.map((order) => (
                <Card key={order.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Order #{order.order_number}
                        </CardTitle>
                        <CardDescription>
                          {order.supplier_profiles?.company_name}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                        <div className="text-lg font-bold mt-1">
                          R{order.total_amount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-muted-foreground">
                      Payment: <Badge variant="outline">{order.payment_status}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Ordered: {new Date(order.created_at).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="saved" className="space-y-4">
            {savedSuppliers.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  No saved suppliers yet. Browse and save your favorites!
                  <div className="mt-4">
                    <Button onClick={() => navigate('/suppliers')}>Browse Suppliers</Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedSuppliers.map((saved) => (
                  <Card key={saved.id} className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => navigate(`/supplier/${saved.supplier_id}`)}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {saved.supplier_profiles?.company_name}
                      </CardTitle>
                      <CardDescription>
                        {saved.supplier_profiles?.city}, {saved.supplier_profiles?.state_province}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {saved.notes && (
                        <p className="text-sm text-muted-foreground">{saved.notes}</p>
                      )}
                      <div className="flex gap-2 mt-2">
                        {saved.supplier_profiles?.is_premium && (
                          <Badge variant="default">Premium</Badge>
                        )}
                        {saved.supplier_profiles?.is_verified && (
                          <Badge variant="secondary">Verified</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="notifications" className="space-y-4">
            {notifications.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  No notifications yet.
                </CardContent>
              </Card>
            ) : (
              notifications.map((notif) => (
                <Card key={notif.id} className={notif.is_read ? 'opacity-60' : ''}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{notif.title}</CardTitle>
                        <CardDescription>
                          {new Date(notif.created_at).toLocaleString()}
                        </CardDescription>
                      </div>
                      {!notif.is_read && (
                        <Badge variant="default">New</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{notif.message}</p>
                    {notif.link && (
                      <Button 
                        variant="link" 
                        className="p-0 h-auto mt-2"
                        onClick={() => navigate(notif.link)}
                      >
                        View Details →
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default BusinessDashboard;
