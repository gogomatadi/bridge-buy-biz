import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export const TestCardInfo = () => {
  const { toast } = useToast();

  const testCards = [
    { number: '4084 0840 8408 4081', description: 'Successful transaction' },
    { number: '4084 0840 8408 4090', description: 'Declined transaction' },
    { number: '5060 9905 8000 0217', description: 'Insufficient funds' },
  ];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text.replace(/\s/g, ''));
    toast({
      title: "Copied to clipboard",
      description: "Card number copied successfully",
    });
  };

  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-500" />
          Test Payment Cards
        </CardTitle>
        <CardDescription className="text-amber-800 dark:text-amber-400">
          Use these test cards to simulate different payment scenarios
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {testCards.map((card, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 rounded-lg bg-white dark:bg-background border border-amber-200 dark:border-amber-800"
          >
            <div className="flex-1">
              <code className="text-sm font-mono font-medium">{card.number}</code>
              <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => copyToClipboard(card.number)}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="mt-4 text-xs text-amber-800 dark:text-amber-400 space-y-1">
          <p>• CVV: Any 3 digits</p>
          <p>• Expiry: Any future date</p>
          <p>• PIN: 1234 (when required)</p>
        </div>
      </CardContent>
    </Card>
  );
};
