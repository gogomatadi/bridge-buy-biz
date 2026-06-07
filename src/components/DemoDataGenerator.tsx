import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const DemoDataGenerator = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const { toast } = useToast();

  const generateDemoData = async () => {
    setIsGenerating(true);
    setShowConfirm(false);
    
    try {
      const { data, error } = await supabase.functions.invoke('generate-demo-data', {
        body: {}
      });

      if (error) throw error;

      setStats(data.stats);
      
      toast({
        title: "Demo data generated successfully!",
        description: `Created ${data.stats.suppliersCreated} suppliers with ${data.stats.productsCreated} products and ${data.stats.reviewsCreated} reviews.`,
      });
    } catch (error: any) {
      console.error('Generation error:', error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate demo data",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Complete Demo Data Generator
          </CardTitle>
          <CardDescription>
            Generate comprehensive sample data with suppliers, products, reviews, and subscriptions across multiple categories
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">What will be created:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>15+ suppliers across 6 different categories</li>
              <li>Beauty & Wellness (Salons, Spas)</li>
              <li>Food & Hospitality (Restaurants, Catering)</li>
              <li>Construction & Hardware</li>
              <li>Electronics & Technology</li>
              <li>Fashion & Textiles</li>
              <li>Automotive Services & Parts</li>
              <li>60+ products and services with pricing</li>
              <li>80+ customer reviews with ratings</li>
              <li>Premium and free tier examples</li>
              <li>Active subscriptions and promotions</li>
            </ul>
          </div>

          {stats && (
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <h4 className="font-medium text-sm">Generation Results:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>✓ Suppliers: {stats.suppliersCreated}</div>
                <div>✓ Products: {stats.productsCreated}</div>
                <div>✓ Reviews: {stats.reviewsCreated}</div>
                <div>✓ Subscriptions: {stats.subscriptionsCreated}</div>
                <div>✓ Promotions: {stats.promotionsCreated}</div>
              </div>
            </div>
          )}

          <Button 
            onClick={() => setShowConfirm(true)}
            disabled={isGenerating}
            className="w-full"
            size="lg"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating Demo Data...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Complete Demo Data
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Generate Demo Data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will create approximately 15+ sample suppliers with complete profiles, 
              products, reviews, and subscriptions. This may take a minute to complete.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={generateDemoData}>
              Generate Data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default DemoDataGenerator;
