import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Database, MapPin, CheckCircle } from 'lucide-react';

const SupplierDataSeeder = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [count, setCount] = useState(50);
  const [result, setResult] = useState<{ inserted: number; distribution: Record<string, number> } | null>(null);
  const { toast } = useToast();

  const generateSuppliers = async () => {
    setIsGenerating(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('generate-suppliers', {
        body: { count }
      });

      if (error) throw error;
      
      setResult({
        inserted: data.inserted,
        distribution: data.distribution
      });

      toast({
        title: "Suppliers generated successfully!",
        description: `Created ${data.inserted} suppliers across all provinces`,
      });

    } catch (error: any) {
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate supplier data",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Supplier Data Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-sm text-muted-foreground">
          Generate realistic South African supplier data distributed across all 9 provinces.
          Each supplier gets a unique user account and varied locations.
        </div>

        <div className="space-y-2">
          <Label htmlFor="count">Number of Suppliers to Generate</Label>
          <Input
            id="count"
            type="number"
            min={10}
            max={200}
            value={count}
            onChange={(e) => setCount(parseInt(e.target.value) || 50)}
            disabled={isGenerating}
          />
          <p className="text-xs text-muted-foreground">
            Suppliers will be evenly distributed across all provinces
          </p>
        </div>

        {isGenerating && (
          <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Generating suppliers across all provinces...</span>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Successfully generated {result.inserted} suppliers</span>
            </div>
            <h4 className="text-sm font-medium">Distribution by Province:</h4>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(result.distribution).map(([province, count]) => (
                <div key={province} className="flex items-center justify-between p-2 bg-muted rounded">
                  <span className="text-sm flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {province}
                  </span>
                  <Badge variant="secondary">{count}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <Button 
          onClick={generateSuppliers}
          disabled={isGenerating}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            'Generate Supplier Data'
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default SupplierDataSeeder;