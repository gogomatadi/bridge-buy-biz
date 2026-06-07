import { useNavigate, useSearchParams } from 'react-router-dom';
import { XCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PaymentFailed = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const reference = searchParams.get('reference');
  const error = searchParams.get('error');

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <Card className="border-red-200 dark:border-red-800">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="rounded-full bg-red-100 dark:bg-red-900/20 p-3">
                  <XCircle className="h-16 w-16 text-red-600 dark:text-red-500" />
                </div>
              </div>
              <CardTitle className="text-3xl">Payment Failed</CardTitle>
              <CardDescription className="text-lg">
                We couldn't process your payment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription className="text-sm">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {reference && (
                <div className="bg-muted rounded-lg p-6">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Transaction Reference</span>
                    <span className="font-mono text-sm">{reference}</span>
                  </div>
                </div>
              )}

              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 space-y-2">
                <p className="font-medium text-amber-900 dark:text-amber-300">
                  Why did this happen?
                </p>
                <ul className="text-sm text-amber-800 dark:text-amber-400 space-y-1 ml-4">
                  <li>• Insufficient funds in your account</li>
                  <li>• Your payment was declined by the bank</li>
                  <li>• You cancelled the transaction</li>
                  <li>• Network or connection issues</li>
                  <li>• Incorrect card details entered</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => navigate('/subscription-management')} 
                  className="flex-1"
                  size="lg"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
                <Button 
                  onClick={() => navigate('/')} 
                  variant="outline"
                  className="flex-1"
                  size="lg"
                >
                  Go Home
                </Button>
              </div>

              <div className="text-center text-sm text-muted-foreground">
                Need help? Contact our{' '}
                <button 
                  onClick={() => navigate('/contact')}
                  className="text-primary hover:underline font-medium"
                >
                  support team
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentFailed;
