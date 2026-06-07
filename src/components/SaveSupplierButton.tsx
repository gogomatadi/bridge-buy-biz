import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';

interface SaveSupplierButtonProps {
  supplierId: string;
}

const SaveSupplierButton = ({ supplierId }: SaveSupplierButtonProps) => {
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    checkIfSaved();
  }, [supplierId]);

  const checkIfSaved = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('business_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (profile) {
      setBusinessId(profile.id);

      const { data } = await supabase
        .from('saved_suppliers')
        .select('id')
        .eq('business_id', profile.id)
        .eq('supplier_id', supplierId)
        .single();

      setIsSaved(!!data);
    }
  };

  const toggleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to save suppliers",
        variant: "destructive",
      });
      return;
    }

    if (!businessId) {
      toast({
        title: "Business profile required",
        description: "Please complete your business registration first",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      if (isSaved) {
        await supabase
          .from('saved_suppliers')
          .delete()
          .eq('business_id', businessId)
          .eq('supplier_id', supplierId);

        setIsSaved(false);
        toast({
          title: "Supplier removed",
          description: "Removed from your saved suppliers",
        });
      } else {
        await supabase
          .from('saved_suppliers')
          .insert({
            business_id: businessId,
            supplier_id: supplierId,
          });

        setIsSaved(true);
        toast({
          title: "Supplier saved",
          description: "Added to your saved suppliers",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={isSaved ? "default" : "outline"}
      size="sm"
      onClick={toggleSave}
      disabled={loading}
    >
      <Heart className={`h-4 w-4 mr-2 ${isSaved ? 'fill-current' : ''}`} />
      {isSaved ? 'Saved' : 'Save Supplier'}
    </Button>
  );
};

export default SaveSupplierButton;
