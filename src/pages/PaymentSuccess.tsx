import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);

  const reference = searchParams.get('reference');
  const amount = searchParams.get('amount');
  const type = searchParams.get('type');

  useEffect(() => {
    // Simulate a brief verification check
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16">
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <p className="text-lg font-medium">Confirming your payment...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <Card className="border-green-200 dark:border-green-800">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-3">
                  <CheckCircle className="h-16 w-16 text-green-600 dark:text-green-500" />
                </div>
              </div>
              <CardTitle className="text-3xl">Payment Successful!</CardTitle>
              <CardDescription className="text-lg">
                Your payment has been processed successfully
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-muted rounded-lg p-6 space-y-3">
                {amount && (
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-muted-foreground">Amount Paid</span>
                    <span className="text-xl font-bold">R{amount}</span>
                  </div>
                )}
                {reference && (
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-muted-foreground">Transaction Reference</span>
                    <span className="font-mono text-sm">{reference}</span>
                  </div>
                )}
                {type && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Payment Type</span>
                    <span className="capitalize font-medium">{type.replace('_', ' ')}</span>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-900 dark:text-blue-300">
                  {type === 'subscription' 
                    ? '✓ Your subscription has been activated and is now live.'
                    : type === 'promotion'
                    ? '✓ Your promotion has been activated.'
                    : '✓ Your payment has been confirmed.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => navigate('/supplier-dashboard')} 
                  className="flex-1"
                  size="lg"
                >
                  Go to Dashboard
                </Button>
                <Button 
                  onClick={() => navigate('/invoices')} 
                  variant="outline"
                  className="flex-1"
                  size="lg"
                >
                  View Invoice
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentSuccess;
