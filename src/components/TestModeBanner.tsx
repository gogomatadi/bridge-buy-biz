import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTestMode } from '@/contexts/TestModeContext';

export const TestModeBanner = () => {
  const { isTestMode } = useTestMode();

  if (!isTestMode) return null;

  return (
    <Alert variant="default" className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
      <AlertTitle className="text-amber-900 dark:text-amber-300">Test Mode Active</AlertTitle>
      <AlertDescription className="text-amber-800 dark:text-amber-400">
        You're currently in test mode. No real charges will be made. Use Paystack test cards for payments.
      </AlertDescription>
    </Alert>
  );
};
