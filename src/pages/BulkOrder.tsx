import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Plus, Trash2, ShoppingCart, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

const bulkOrderSchema = z.object({
  items: z.array(z.object({
    product_category: z.string().min(1, "Category is required"),
    product_name: z.string().min(1, "Product name is required"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    unit: z.string().min(1, "Unit is required"),
  })).min(1, "At least one item is required"),
  delivery_address: z.string().min(5, "Delivery address is required"),
  delivery_date: z.string().optional(),
  notes: z.string().optional(),
});

interface OrderItem {
  product_category: string;
  product_name: string;
  quantity: number;
  unit: string;
}

const BulkOrder = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const supplierId = searchParams.get('supplier');
  const { toast } = useToast();
  
  const [businessProfile, setBusinessProfile] = useState<any>(null);
  const [supplierProfile, setSupplierProfile] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([
    { product_category: '', product_name: '', quantity: 1, unit: 'units' }
  ]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const productCategories = [
    'Food & Beverages',
    'Household Products',
    'Personal Care',
    'Stationery & Office Supplies',
    'Hardware & Tools',
    'Electrical Supplies',
    'Plumbing Supplies',
    'Automotive Parts',
    'Textiles & Clothing',
    'Other'
  ];

  const units = ['units', 'kg', 'litres', 'boxes', 'cartons', 'pallets', 'bags'];

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      navigate('/auth');
      return;
    }

    await loadBusinessProfile(user.id);
    if (supplierId) {
      await loadSupplierProfile(supplierId);
    }
  };

  const loadBusinessProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('business_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Business profile not found. Please register first.",
        variant: "destructive",
      });
      navigate('/register');
      return;
    }

    setBusinessProfile(data);
    setDeliveryAddress(data.street_address || '');
  };

  const loadSupplierProfile = async (id: string) => {
    const { data, error } = await supabase
      .from('supplier_profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (!error && data) {
      setSupplierProfile(data);
    }
  };

  const addOrderItem = () => {
    setOrderItems([...orderItems, { product_category: '', product_name: '', quantity: 1, unit: 'units' }]);
  };

  const removeOrderItem = (index: number) => {
    if (orderItems.length > 1) {
      setOrderItems(orderItems.filter((_, i) => i !== index));
    }
  };

  const updateOrderItem = (index: number, field: keyof OrderItem, value: any) => {
    const updated = [...orderItems];
    updated[index] = { ...updated[index], [field]: value };
    setOrderItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate form data
      bulkOrderSchema.parse({
        items: orderItems,
        delivery_address: deliveryAddress,
        delivery_date: deliveryDate || undefined,
        notes: notes || undefined,
      });

      if (!businessProfile) {
        throw new Error('Business profile not found');
      }

      // Create quote request with bulk order details
      const { error } = await supabase
        .from('quote_requests')
        .insert({
          business_id: businessProfile.id,
          supplier_id: supplierId,
          requester_name: businessProfile.business_name,
          requester_email: businessProfile.business_email || '',
          requester_phone: businessProfile.business_phone || '',
          company_name: businessProfile.business_name,
          message: `Bulk Order Request:\n\nItems:\n${orderItems.map((item, i) => 
            `${i + 1}. ${item.product_name} (${item.product_category}) - ${item.quantity} ${item.unit}`
          ).join('\n')}\n\nDelivery Address: ${deliveryAddress}\n${deliveryDate ? `Delivery Date: ${deliveryDate}\n` : ''}${notes ? `\nNotes: ${notes}` : ''}`,
          product_categories: [...new Set(orderItems.map(item => item.product_category))],
          status: 'pending'
        });

      if (error) throw error;

      toast({
        title: "Bulk Order Submitted",
        description: "Your bulk order request has been sent to the supplier. They will contact you with a quote.",
      });

      navigate('/business-dashboard');
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/suppliers')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2 mb-2">
            <ShoppingCart className="h-8 w-8" />
            Bulk Order Request
          </h1>
          <p className="text-muted-foreground">
            Submit a bulk order request to {supplierProfile ? supplierProfile.company_name : 'supplier'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order Items</CardTitle>
              <CardDescription>
                Add all items you want to order in bulk
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {orderItems.map((item, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline">Item {index + 1}</Badge>
                    {orderItems.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeOrderItem(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Product Category</Label>
                      <Select
                        value={item.product_category}
                        onValueChange={(value) => updateOrderItem(index, 'product_category', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {productCategories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Product Name</Label>
                      <Input
                        value={item.product_name}
                        onChange={(e) => updateOrderItem(index, 'product_name', e.target.value)}
                        placeholder="Enter product name"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateOrderItem(index, 'quantity', parseInt(e.target.value) || 1)}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Select
                        value={item.unit}
                        onValueChange={(value) => updateOrderItem(index, 'unit', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={addOrderItem}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Item
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Details</CardTitle>
              <CardDescription>
                Provide delivery address and preferred delivery date
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="delivery_address">Delivery Address</Label>
                <Textarea
                  id="delivery_address"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter full delivery address"
                  required
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="delivery_date">Preferred Delivery Date (Optional)</Label>
                <Input
                  id="delivery_date"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special requirements or instructions..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4">
            <Button type="button" variant="outline" onClick={() => navigate('/suppliers')} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              <Package className="h-4 w-4 mr-2" />
              {isLoading ? 'Submitting...' : 'Submit Bulk Order Request'}
            </Button>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default BulkOrder;
